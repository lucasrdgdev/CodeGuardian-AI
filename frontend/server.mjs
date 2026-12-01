import http from 'node:http';
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { DB_PATH, dbOk, recentExecutions, findBySession, executionFlow } from './n8n-db.mjs';
import { evidenceMarkdown, metrics } from './evidence.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, 'public');
const AUDITS = join(HERE, 'audits');
const CONFIG = join(HERE, 'config.json');
const PORT = Number(process.env.PORT || 8787);
const N8N = (process.env.N8N_URL || 'http://127.0.0.1:5678').replace(/\/$/, '');
const LMS = (process.env.LMSTUDIO_URL || 'http://127.0.0.1:1234/v1').replace(/\/$/, '');
await mkdir(AUDITS, { recursive: true });

const ENGINES = {
  local: { label: 'Local (LM Studio)', workflowId: 'CodeGuardianAIv4', chatPath: '/webhook/codeguardian-chat-v4/chat' },
  gemini: { label: 'Gemini (cloud API)', workflowId: 'CodeGuardianAIv4Gem', chatPath: '/webhook/codeguardian-chat-v4-gemini/chat' },
  groq: { label: 'Groq (cloud API)', workflowId: 'CodeGuardianAIv4Groq', chatPath: '/webhook/codeguardian-chat-v4-groq/chat' },
};
const WORKFLOWS = Object.values(ENGINES).map((e) => e.workflowId);
const DEFAULTS = {
  engine: 'local',
  max_rodadas: 1,
  modelos: {
    local: { atlas: 'qwen/qwen3-4b-2507', max: 'qwen/qwen3-4b-2507', especialistas: 'qwen/qwen3.5-2b' },
    gemini: { atlas: 'gemma-4-26b-a4b-it', max: 'gemma-4-26b-a4b-it', especialistas: 'gemma-4-26b-a4b-it' },
    groq: { atlas: 'openai/gpt-oss-120b', max: 'openai/gpt-oss-120b', especialistas: 'openai/gpt-oss-120b' },
  },
  gemini_models: ['gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-4-hydrogen', 'gemini-4-carbon', 'gemini-4-neon', 'gemini-3.1-pro-preview'],
  groq_models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
};
const loadConfig = async () => {
  try {
    const c = JSON.parse(await readFile(CONFIG, 'utf8'));
    return { ...DEFAULTS, ...c, gemini_models: DEFAULTS.gemini_models, groq_models: DEFAULTS.groq_models, modelos: Object.fromEntries(Object.keys(ENGINES).map((k) => [k, { ...DEFAULTS.modelos[k], ...c.modelos?.[k] }])) };
  } catch { return structuredClone(DEFAULTS); }
};
const ROLES = ['atlas', 'max', 'especialistas', 'CLARA', 'TITO', 'BETO', 'VERA', 'TESSA', 'DUDA'];
const cleanModels = (m = {}) => Object.fromEntries(Object.entries(m).filter(([k, v]) => ROLES.includes(k) && typeof v === 'string' && v.trim() && v.length < 120).map(([k, v]) => [k, v.trim()]));

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8' };
const send = (res, status, body, type = 'application/json; charset=utf-8', extra = {}) => {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req) => new Promise((ok, fail) => { let b = ''; req.on('data', (d) => { b += d; if (b.length > 2e6) req.destroy(); }); req.on('end', () => ok(b)); req.on('error', fail); });
const stamp = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; };
const save = (a) => writeFile(join(AUDITS, `${a.id}.json`), JSON.stringify(a, null, 2));
const readAudit = async (id) => JSON.parse(await readFile(join(AUDITS, `${id}.json`), 'utf8'));
const allAudits = async () => Promise.all((await readdir(AUDITS)).filter((f) => f.endsWith('.json')).map(async (f) => JSON.parse(await readFile(join(AUDITS, f), 'utf8'))));

function call(url, { method = 'GET', body = null, timeout = 0 } = {}) {
  return new Promise((ok, fail) => {
    const req = http.request(new URL(url), { method, headers: body ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } : {} }, (res) => {
      let t = ''; res.setEncoding('utf8'); res.on('data', (d) => (t += d)); res.on('end', () => ok({ status: res.statusCode, text: t }));
    });
    if (timeout) req.setTimeout(timeout, () => req.destroy(new Error('timeout')));
    req.on('error', fail);
    req.end(body || undefined);
  });
}

const inFlight = new Set();
async function runAudit(audit) {
  const eng = ENGINES[audit.engine];
  inFlight.add(audit.id);
  try {
    const body = { action: 'sendMessage', sessionId: audit.id, chatInput: audit.briefing, metadata: { modelos: audit.modelos, max_rodadas: audit.max_rodadas } };
    const r = await call(N8N + eng.chatPath, { method: 'POST', body: JSON.stringify(body) });
    let data = null;
    try { data = JSON.parse(r.text); } catch { }
    if (r.status !== 200 || !data) {
      const hint = r.status === 404 ? ` The workflow ${eng.workflowId} must be published in n8n (and n8n running).` : '';
      throw new Error(`n8n answered HTTP ${r.status}.${hint} ${r.text.slice(0, 200)}`);
    }
    const result = Array.isArray(data) ? data[0]?.json || data[0] : data.json || data;
    Object.assign(audit, { status: 'done', finishedAt: new Date().toISOString(), result, executionId: result.execucao ? String(result.execucao) : audit.executionId });
  } catch (e) {
    Object.assign(audit, { status: 'error', finishedAt: new Date().toISOString(), error: e.message });
  }
  if (!audit.executionId) audit.executionId = findBySession([eng.workflowId], audit.id, audit.startedAt);
  inFlight.delete(audit.id);
  keepFlow(audit);
  await save(audit);
}

function keepFlow(a) {
  if (!a.executionId || a.status === 'running') return false;
  if (a.flow && !['running', 'new'].includes(a.flow.status)) return false;
  const f = executionFlow(a.executionId);
  if (!f) return false;
  a.flow = f;
  return true;
}
const flowOf = (a) => (a.executionId && executionFlow(a.executionId)) || a.flow || null;

const summary = (a) => {
  const rel = a.result?.output || '';
  const title = (rel.match(/Quality Report:\s*(.+)/) || [])[1]?.trim() || (a.briefing || '').split('\n')[0].slice(0, 60);
  const doFluxo = (who) => a.flow?.passos.find((p) => p.tipo === 'agente' && p.agente === who)?.modelo;
  const m = a.modelos || a.result?.modelos || (a.flow ? { atlas: doFluxo('ATLAS'), max: doFluxo('MAX'), especialistas: doFluxo('CLARA') } : null);
  const curto = (x) => String(x || '').replace(/^.*\//, '').replace(/^qwen3\.5-2b$/, '2B').replace(/^qwen3-4b-2507$/, '4B');
  const models = !m ? null : (['gemini', 'groq'].includes(a.engine) ? curto(m.especialistas)
    : m.atlas === m.especialistas ? `todos ${curto(m.atlas)}` : `especialistas ${curto(m.especialistas)} · ATLAS/MAX ${curto(m.atlas)}`);
  return { id: a.id, status: a.status, startedAt: a.startedAt, title, verdict: a.result?.veredito || null, seconds: a.result?.duracao_s || null,
    source: a.source || 'front-end', engine: a.engine || 'local', executionId: a.executionId || null, models };
};
const isoOf = (s) => (s ? new Date(String(s).replace(' ', 'T') + (/Z|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z')).toISOString() : null);
const engineOf = (wf) => Object.keys(ENGINES).find((k) => ENGINES[k].workflowId === wf) || 'local';

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/health') {
      const ok = async (u) => { try { const r = await call(u, { timeout: 2500 }); return r.status; } catch { return 0; } };
      const [n8n, lms] = await Promise.all([ok(N8N + '/healthz'), ok(LMS + '/models')]);
      return send(res, 200, { n8n: n8n === 200, lmstudio: lms === 200, db: dbOk(), dbPath: DB_PATH, n8nUrl: N8N, lmstudioUrl: LMS });
    }
    if (p === '/api/config' && req.method === 'GET') return send(res, 200, { ...(await loadConfig()), engines: Object.fromEntries(Object.entries(ENGINES).map(([k, e]) => [k, e.label])) });
    if (p === '/api/config' && req.method === 'PUT') {
      const b = JSON.parse((await readBody(req)) || '{}');
      const c = await loadConfig();
      if (ENGINES[b.engine]) c.engine = b.engine;
      if ([0, 1, 2].includes(Number(b.max_rodadas))) c.max_rodadas = Number(b.max_rodadas);
      for (const k of Object.keys(ENGINES)) if (b.modelos?.[k]) c.modelos[k] = { ...DEFAULTS.modelos[k], ...cleanModels(b.modelos[k]) };
      const { gemini_models, groq_models, ...saved } = c;
      await writeFile(CONFIG, JSON.stringify(saved, null, 2));
      return send(res, 200, c);
    }
    if (p === '/api/models') {
      const c = await loadConfig();
      let local = [];
      try { const r = await call(LMS + '/models', { timeout: 3000 }); local = JSON.parse(r.text).data.map((m) => m.id).filter((id) => !/embed/i.test(id)); } catch { }
      return send(res, 200, { local, gemini: c.gemini_models, groq: c.groq_models });
    }
    if (p === '/api/sample') {
      const arquivo = url.searchParams.get('nome') === 'faculdade' ? 'briefing-defeitos-plantados.md' : 'briefing.md';
      const md = await readFile(join(HERE, '..', 'docs', arquivo), 'utf8').catch(() => readFile(join(HERE, 'briefing-exemplo.md'), 'utf8'));
      return send(res, 200, { briefing: (md.replace(/\r\n/g, '\n').match(/```[a-z]*\n([\s\S]*?)```/) || [])[1]?.trim() || '' });
    }
    if (p === '/api/audits' && req.method === 'GET') {
      const audits = await allAudits();
      const linked = new Set(audits.map((a) => a.executionId).filter(Boolean).map(String));
      const extras = recentExecutions(WORKFLOWS, 30).filter((e) => !linked.has(e.id) && (e.status === 'success' || e.status === 'running'))
        .filter((e) => !audits.some((a) => a.status === 'running' && engineOf(e.workflowId) === (a.engine || 'local')));
      const list = [...audits.map(summary), ...extras.map((e) => ({ id: 'exec-' + e.id, status: e.status === 'running' ? 'running' : 'done', startedAt: isoOf(e.startedAt),
        title: `Execução ${e.id} do n8n`, verdict: null, seconds: e.stoppedAt ? Math.round((new Date(isoOf(e.stoppedAt)) - new Date(isoOf(e.startedAt))) / 1000) : null,
        source: 'n8n ' + e.mode, engine: engineOf(e.workflowId), executionId: e.id }))];
      return send(res, 200, list.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt))));
    }
    if (p === '/api/audits' && req.method === 'POST') {
      const b = JSON.parse((await readBody(req)) || '{}');
      if (!b.briefing || b.briefing.trim().length < 40) return send(res, 400, { error: 'The briefing is too short (at least 40 characters).' });
      const c = await loadConfig();
      const engine = ENGINES[b.engine] ? b.engine : c.engine;
      const modelos = { ...c.modelos[engine], ...cleanModels(b.modelos) };
      const max_rodadas = [0, 1, 2].includes(Number(b.max_rodadas)) ? Number(b.max_rodadas) : c.max_rodadas;
      const audit = { id: `${stamp()}_${randomUUID().slice(0, 4)}`, status: 'running', startedAt: new Date().toISOString(), briefing: b.briefing.trim(),
        source: 'front-end', engine, modelos, max_rodadas };
      await save(audit);
      runAudit(audit);
      return send(res, 202, { id: audit.id });
    }
    let m = p.match(/^\/api\/audits\/(exec-(\d+))$/);
    if (m) {
      const f = executionFlow(m[2]);
      if (!f) return send(res, 404, { error: 'Execution not found' });
      const fim = f.resultado;
      return send(res, 200, { id: m[1], status: f.status === 'running' ? 'running' : f.status === 'success' ? 'done' : 'error', startedAt: isoOf(f.startedAt),
        briefing: f.passos.find((s) => s.tipo === 'entrada')?.briefing || '', source: 'n8n', engine: engineOf(f.workflowId), executionId: f.id,
        result: fim || null, error: f.erro });
    }
    m = p.match(/^\/api\/audits\/([\w.-]+)$/);
    if (m) {
      let a;
      try { a = await readAudit(m[1]); } catch { return send(res, 404, { error: 'Audit not found' }); }
      if (a.status === 'running' && !a.executionId) {
        const id = findBySession([ENGINES[a.engine || 'local'].workflowId], a.id, a.startedAt);
        if (id) { a.executionId = id; await save(a); }
      }
      if (a.status === 'running' && a.executionId && !inFlight.has(a.id)) {
        const f = executionFlow(a.executionId);
        if (f && f.status === 'success' && f.resultado) { Object.assign(a, { status: 'done', finishedAt: isoOf(f.stoppedAt), result: f.resultado }); keepFlow(a); await save(a); }
        else if (f && !['running', 'new', 'waiting'].includes(f.status)) { Object.assign(a, { status: 'error', finishedAt: isoOf(f.stoppedAt), error: f.erro || `The n8n execution ended with status "${f.status}".` }); keepFlow(a); await save(a); }
      }
      const { flow, ...semFluxo } = a;
      return send(res, 200, { ...semFluxo, hasFlow: !!(flow || a.executionId) });
    }
    m = p.match(/^\/api\/audits\/([\w.-]+)\/(flow|evidence\.md)$/);
    if (m) {
      let f = null;
      const ex = m[1].match(/^exec-(\d+)$/);
      if (ex) f = executionFlow(ex[1]);
      else { try { f = flowOf(await readAudit(m[1])); } catch { } }
      if (!f) return send(res, 404, { error: 'No flow for this audit: n8n\'s database does not have its execution, and no copy was saved.' });
      if (m[2] === 'flow') return send(res, 200, f);
      return send(res, 200, evidenceMarkdown(f), 'text/markdown; charset=utf-8', { 'content-disposition': `attachment; filename="codeguardian-exec-${f.id}-evidencias.md"` });
    }
    if (p === '/api/compare') {
      const runs = recentExecutions(WORKFLOWS, 40).filter((e) => e.status === 'success');
      const vistos = new Set(runs.map((e) => e.id));
      const audits = await allAudits();
      const abrir = (id) => audits.find((a) => String(a.executionId) === String(id))?.id || 'exec-' + id;
      const daqui = runs.map((e) => { const f = executionFlow(e.id); return f ? { engine: engineOf(e.workflowId), abrir: abrir(e.id), ...metrics(f) } : null; });
      const copias = audits.filter((a) => a.flow?.status === 'success' && !vistos.has(String(a.flow.id)))
        .map((a) => ({ engine: engineOf(a.flow.workflowId), abrir: a.id, ...metrics(a.flow) }));
      return send(res, 200, [...daqui, ...copias].filter(Boolean).sort((a, b) => Number(b.execucao) - Number(a.execucao)));
    }
    const path = normalize(join(PUBLIC, p === '/' ? 'index.html' : decodeURIComponent(p)));
    if (!path.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
    try { return send(res, 200, await readFile(path), TYPES[extname(path)] || 'application/octet-stream'); } catch { return send(res, 404, 'Not found', 'text/plain'); }
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
});

for (const a of await allAudits()) {
  if (a.status !== 'running') { if (keepFlow(a)) await save(a); continue; }
  const id = a.executionId || findBySession([ENGINES[a.engine || 'local'].workflowId], a.id, a.startedAt);
  if (id) { if (!a.executionId) await save({ ...a, executionId: id }); continue; }
  await save({ ...a, status: 'error', error: 'The front-end server restarted before n8n started this audit. See n8n → Executions.' });
}
server.listen(PORT, () => console.log(`CodeGuardian front-end: http://localhost:${PORT}  (n8n: ${N8N} · db: ${DB_PATH})`));
