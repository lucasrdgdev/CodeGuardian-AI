import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export const DB_PATH = process.env.N8N_DB || join(process.env.N8N_USER_FOLDER || homedir(), '.n8n', 'database.sqlite');
let db = null;
function open() {
  if (db) return db;
  if (!existsSync(DB_PATH)) return null;
  try { db = new DatabaseSync(DB_PATH, { readOnly: true }); } catch { db = null; }
  return db;
}
export const dbOk = () => !!open();

function unflat(text) {
  const P = String, skip = {};
  const input = JSON.parse(text, (_, v) => (typeof v === 'string' ? new P(v) : v)).map((v) => (v instanceof P ? String(v) : v));
  const revive = (parsed, out) => {
    const lazy = [];
    for (const k of Object.keys(out)) {
      const v = out[k];
      if (v instanceof P) {
        const t = input[v];
        if (typeof t === 'object' && t && !parsed.has(t)) { parsed.add(t); out[k] = skip; lazy.push([k, t]); } else out[k] = t;
      }
    }
    for (const [k, t] of lazy) out[k] = revive(parsed, t);
    return out;
  };
  const root = input[0];
  return typeof root === 'object' && root ? revive(new Set(), root) : root;
}

const marks = (ids) => ids.map(() => '?').join(',');

export function recentExecutions(workflowIds, limit = 40) {
  const d = open();
  if (!d || !workflowIds.length) return [];
  return d.prepare(`select id, workflowId, status, mode, startedAt, stoppedAt from execution_entity
    where workflowId in (${marks(workflowIds)}) and deletedAt is null order by id desc limit ?`).all(...workflowIds, limit)
    .map((r) => ({ ...r, id: String(r.id) }));
}

export function findBySession(workflowIds, sessionId, sinceIso) {
  const d = open();
  if (!d || !sessionId) return null;
  const since = new Date(new Date(sinceIso).getTime() - 120000).toISOString().replace('T', ' ').slice(0, 19);
  const r = d.prepare(`select e.id from execution_entity e join execution_data x on x.executionId = e.id
    where e.workflowId in (${marks(workflowIds)}) and e.startedAt >= ? and instr(x.data, ?) > 0 order by e.id desc limit 1`)
    .get(...workflowIds, since, sessionId);
  return r ? String(r.id) : null;
}

const AGENT_NODE = /^(?:1 · (?:ATLAS|Orchestrator) · (Plan|Arbitrate|Review)|\d · ([\w ]+) \((\w+)\)|(\w+) · (Round table|Reply)|8 · Report \(MAX\))$/;
function whoAndPhase(name) {
  if (name === '8 · Report (MAX)') return { agente: 'MAX', fase: 'report' };
  const v3 = name.match(/^\d+b · ([\w ]+) discusses \((\w+)\)$/);
  if (v3) return { agente: v3[2], fase: 'table', dimensao: v3[1] };
  const m = name.match(AGENT_NODE);
  if (!m) return null;
  if (m[1]) return { agente: 'ATLAS', fase: { Plan: 'plan', Arbitrate: 'arb', Review: 'check' }[m[1]] };
  if (m[3]) return { agente: m[3], fase: 'review', dimensao: m[2] };
  if (m[4]) return { agente: m[4], fase: m[5] === 'Reply' ? 'reply' : 'table' };
  return { agente: 'MAX', fase: 'report' };
}
function semPensar(t) {
  if (t == null) return { resposta: null, pensamento: null };
  const partes = [];
  let resposta = String(t).replace(/<(thought|think)>([\s\S]*?)<\/\1>/g, (_, __, p) => { partes.push(p.trim()); return ''; });
  resposta = resposta.replace(/<(thought|think)>([\s\S]*)$/, (_, __, p) => { partes.push(p.trim()); return ''; }).trim();
  return { resposta, pensamento: partes.length ? partes.join('\n\n') : null };
}

function splitMessages(text) {
  const parts = [];
  const re = /(?:^|\n)(System|Human|AI): /g;
  let m, last = null;
  while ((m = re.exec(text))) {
    if (last) last.text = text.slice(last.end, m.index);
    last = { role: m[1], start: m.index, end: m.index + m[0].length };
    parts.push(last);
  }
  if (last) last.text = text.slice(last.end);
  return parts.map((p) => ({ role: p.role, text: p.text.trim() }));
}
const lastRoteiro = (run) => {
  const j = run?.data?.main?.[0]?.[0]?.json;
  const r = j?.roteiro;
  return r && r.length ? r[r.length - 1] : null;
};

const cache = new Map();
export function executionFlow(id) {
  const d = open();
  if (!d) return null;
  const e = d.prepare('select id, workflowId, status, startedAt, stoppedAt from execution_entity where id = ?').get(id);
  if (!e) return null;
  const size = d.prepare('select length(data) n from execution_data where executionId = ?').get(id)?.n || 0;
  const key = `${e.status}:${size}`;
  if (cache.get(id)?.key === key) return cache.get(id).flow;

  const row = d.prepare('select data, workflowData from execution_data where executionId = ?').get(id);
  const data = unflat(row.data);
  const runData = data?.resultData?.runData || {};
  const steps = [];
  const sistemas = {};
  let resultado = null;
  const ms = (t) => (typeof t === 'number' ? t : 0);

  const chamadas = {};
  for (const [node, runs] of Object.entries(runData)) {
    if (!/^LLM · /.test(node)) continue;
    runs.forEach((r) => {
      const src = r.source?.[0];
      if (!src) return;
      const inp = r.inputOverride?.ai_languageModel?.[0]?.[0]?.json || {};
      const out = r.data?.ai_languageModel?.[0]?.[0]?.json || {};
      const tu = out.tokenUsage || out.tokenUsageEstimate || {};
      const o = inp.options || {};
      chamadas[`${src.previousNode}#${src.previousNodeRun ?? 0}`] = {
        modelo: o.model || null,
        provedor: /googleapis/.test(o.configuration?.baseURL || '') ? 'gemini' : 'lmstudio',
        temperatura: o.temperature, max_tokens: o.max_tokens,
        entrada: splitMessages(String((inp.messages || [])[0] || '')),
        tokens: { entrada: tu.promptTokens ?? null, saida: tu.completionTokens ?? null },
        ms: r.executionTime, erro: r.error?.message || null,
      };
    });
  }

  const tentou = {}, respondeu = {};
  for (const [node, runs] of Object.entries(runData)) {
    runs.forEach((r, i) => {
      const base = { no: node, execucao: i, inicio: r.startTime, ms: ms(r.executionTime), erro: r.error?.message || null };
      const wp = whoAndPhase(node);
      if (wp) {
        const c = chamadas[`${node}#${i}`] || {};
        if (!r.error && !(r.data?.main?.[0] || []).length && (r.data?.main?.[1] || []).length) {
          const t = (tentou[node] ||= { n: 0, erro: null });
          t.n++; t.erro = String(r.data.main[1][0]?.json?.error || c.erro || '').slice(0, 300) || null;
          return;
        }
        const vez = (respondeu[node] = (respondeu[node] ?? -1) + 1);
        const t = tentou[node]; delete tentou[node];
        const partes = c.entrada || [];
        const sys = partes.find((p) => p.role === 'System');
        if (sys && !sistemas[wp.agente]) sistemas[wp.agente] = sys.text;
        const conversa = partes.filter((p) => p.role !== 'System');
        const { resposta, pensamento } = semPensar(r.data?.main?.[0]?.[0]?.json?.output ?? null);
        steps.push({ ...base, tipo: 'agente', ...wp, rodada: (wp.fase === 'report' || wp.fase === 'check') ? vez : undefined,
          tentativas: t ? t.n + 1 : undefined, erro_api: t?.erro || undefined,
          modelo: c.modelo, provedor: c.provedor, temperatura: c.temperatura, tokens: c.tokens,
          memoria: conversa.slice(0, -1), mensagem: conversa.length ? conversa[conversa.length - 1].text : '',
          saida: resposta, pensamento, erro: base.erro || c.erro || null });
        return;
      }
      if (node === 'Initial state') {
        const j = r.data?.main?.[0]?.[0]?.json || {};
        steps.push({ ...base, tipo: 'entrada', fase: 'input', briefing: j.briefing, modelos: j.modelos, max_rodadas: j.max_rodadas, provedor: j.provedor });
      } else if (['Apply round table', 'Apply replies', 'Evaluate verdict'].includes(node)) {
        const ult = lastRoteiro(r);
        const fase = { 'Apply round table': 'table', 'Apply replies': 'reply', 'Evaluate verdict': 'check' }[node];
        steps.push({ ...base, tipo: 'codigo', fase, rodada: node === 'Evaluate verdict' ? i : undefined, titulo: ult?.etapa || node, texto: ult?.texto || '',
          veredito: node === 'Evaluate verdict' ? r.data?.main?.[0]?.[0]?.json?.veredito : undefined });
      } else if (/challenged\?$|^Conflicts left\?$|^Stop\?$/.test(node)) {
        const sim = (r.data?.main?.[0] || []).length > 0;
        steps.push({ ...base, tipo: 'decisao', fase: /challenged/.test(node) ? 'reply' : node === 'Stop?' ? 'check' : 'arb', pergunta: node, resposta: sim });
      } else if (node === 'Final result') {
        const j = r.data?.main?.[0]?.[0]?.json || {};
        resultado = j;
        steps.push({ ...base, tipo: 'fim', fase: 'end', veredito: j.veredito, duracao_s: j.duracao_s, rodadas: j.rodadas });
      }
    });
  }
  steps.sort((a, b) => a.inicio - b.inicio || (a.execucao - b.execucao));

  const pilha = data?.executionData?.nodeExecutionStack || [];
  const rodando = e.status === 'running' || e.status === 'new';
  const flow = {
    id: String(e.id), workflowId: e.workflowId, status: e.status, startedAt: e.startedAt, stoppedAt: e.stoppedAt,
    proximo: rodando && pilha[0]?.node?.name ? { no: pilha[0].node.name, ...(whoAndPhase(pilha[0].node.name) || {}) } : null,
    erro: data?.resultData?.error?.message || null,
    sistemas, passos: steps, resultado,
  };
  cache.set(id, { key, flow });
  return flow;
}
