const AGENTS = {
  ATLAS: { role: 'Orquestrador', color: '#2f55d4' },
  CLARA: { role: 'Requisitos', color: '#c2255c' },
  TITO: { role: 'Arquitetura', color: '#d9480f' },
  BETO: { role: 'Boas práticas', color: '#2b8a3e' },
  VERA: { role: 'Segurança', color: '#862e9c' },
  TESSA: { role: 'Testes', color: '#0b7285' },
  DUDA: { role: 'DevOps', color: '#a87b00' },
  MAX: { role: 'Relatório', color: '#5c6370' },
};
const SPECIALISTS = ['CLARA', 'TITO', 'BETO', 'VERA', 'TESSA', 'DUDA'];
const DA = (n) => (['CLARA', 'VERA', 'TESSA', 'DUDA'].includes(n) ? 'da' : 'do');
const DIM = { Requirements: 'CLARA', Architecture: 'TITO', 'Code Practices': 'BETO', Security: 'VERA', Testing: 'TESSA', DevOps: 'DUDA' };
const PHASES = [
  { key: 'plan', label: 'ATLAS planeja a auditoria', who: ['ATLAS'], sec: 115 },
  { key: 'review', label: 'Cada especialista analisa a sua área', who: SPECIALISTS, sec: 230 },
  { key: 'table', label: 'Mesa redonda: o time discute', who: SPECIALISTS, sec: 330 },
  { key: 'reply', label: 'Réplicas de quem foi contestado', who: [], sec: 90 },
  { key: 'arb', label: 'ATLAS decide o que sobrou', who: ['ATLAS'], sec: 150 },
  { key: 'report', label: 'MAX escreve o relatório', who: ['MAX'], sec: 300 },
  { key: 'check', label: 'ATLAS revisa o relatório', who: ['ATLAS'], sec: 220 },
];
const STAGE = {
  input: 'Entrada', plan: '1. Plano do ATLAS', review: '2. Pareceres', table: '3. Mesa redonda',
  reply: '4. Réplicas', arb: '5. Arbitragem', report: '6. Relatório do MAX', check: '6. Revisão do ATLAS', end: 'Fim',
};
const STEP_NAME = { plan: 'Plano', review: 'Parecer', table: 'Mesa redonda', reply: 'Réplica', arb: 'Arbitragem', report: 'Relatório', check: 'Revisão' };
const STAGE_NAME = { plan: 'Plano', review: 'Pareceres', table: 'Mesa redonda', reply: 'Réplicas', arb: 'Arbitragem', report: 'Relatório', check: 'Revisão' };

const PROVEDOR = {
  groq: { nome: 'Groq', desc: 'API na nuvem · cerca de 5 min' },
  gemini: { nome: 'Google AI Studio', desc: 'API na nuvem · 2 a 6 min' },
  local: { nome: 'Local', desc: 'LM Studio, Ollama ou API compatível' },
};
const CATALOGO = {
  'openai/gpt-oss-120b': { nome: 'GPT-OSS 120B', desc: 'Modelo aberto. 8 de 10 no teste dos defeitos, em 5 min.', nota: '8/10', rec: true },
  'openai/gpt-oss-20b': { nome: 'GPT-OSS 20B', desc: 'Versão menor, gasta menos da cota diária.' },
  'llama-3.3-70b-versatile': { nome: 'Llama 3.3 70B', desc: 'Modelo aberto da Meta.' },
  'llama-3.1-8b-instant': { nome: 'Llama 3.1 8B', desc: 'Pequeno e rápido.' },
  'gemma-4-26b-a4b-it': { nome: 'Gemma 4 26B', desc: 'Modelo aberto do Google. Melhor nota no teste dos defeitos.', nota: '8,3/10', rec: true },
  'gemma-4-31b-it': { nome: 'Gemma 4 31B', desc: 'Versão maior do Gemma 4.' },
  'gemini-3.6-flash': { nome: 'Gemini 3.6 Flash', desc: 'No plano grátis, a API para no meio da auditoria.', aviso: 'Cota curta' },
  'gemini-3.5-flash': { nome: 'Gemini 3.5 Flash', desc: '' },
  'gemini-3-flash-preview': { nome: 'Gemini 3 Flash', desc: 'Versão de prévia.' },
  'gemini-3.1-pro-preview': { nome: 'Gemini 3.1 Pro', desc: 'Versão de prévia.' },
  'qwen/qwen3-4b-2507': { nome: 'Qwen3 4B', desc: 'Roda num PC de 8 GB. Todos no 4B: 6 de 10, cerca de 74 min.', nota: '6/10' },
  'qwen/qwen3.5-2b': { nome: 'Qwen3.5 2B', desc: 'O mais leve. Feito para os especialistas.' },
};
const PRESET_PC = { nome: 'Qwen3 4B + Qwen3.5 2B', desc: '4B no ATLAS e no MAX, 2B nos especialistas: 5 de 10, cerca de 27 min.', nota: '5/10', rec: true,
  modelos: { atlas: 'qwen/qwen3-4b-2507', max: 'qwen/qwen3-4b-2507', especialistas: 'qwen/qwen3.5-2b' } };

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  columns: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16M15 4v16"/>',
  settings: '<path d="M3 6h11M18 6h3M3 12h4M11 12h10M3 18h9M16 18h5"/><path d="M14 4v4M7 10v4M12 16v4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M10 2.5v3.5M14 2.5v3.5M10 18v3.5M14 18v3.5M2.5 10h3.5M2.5 14h3.5M18 10h3.5M18 14h3.5"/>',
  flow: '<rect x="3" y="3.5" width="7" height="6" rx="1"/><rect x="14" y="14.5" width="7" height="6" rx="1"/><path d="M6.5 9.5v3a2 2 0 0 0 2 2H14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  plug: '<path d="M9 2.5V7M15 2.5V7M6.5 7h11v4a5.5 5.5 0 0 1-11 0zM12 16.5v5"/>',
  copy: '<rect x="9" y="9" width="11.5" height="11.5" rx="1.5"/><path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5"/>',
  download: '<path d="M12 3.5v12M7 10.5l5 5 5-5M4.5 20.5h15"/>',
  file: '<path d="M14 3.5H6.5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8z"/><path d="M14 3.5V8h4.5M9 13h6M9 16.5h6"/>',
  alert: '<path d="M12 9.5v4M12 17h.01"/><path d="M10.3 4.2 2.7 17.5A2 2 0 0 0 4.4 20.5h15.2a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const fillIcons = (root = document) => root.querySelectorAll('[data-icon]').forEach((el) => { if (!el.firstElementChild) el.insertAdjacentHTML('afterbegin', ic(el.dataset.icon)); });

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const main = $('#main');
const input = $('#input');
let current = null;
let poll = null;
let config = null;
let modelsAvail = { local: [], gemini: [], groq: [] };
let lastHealth = null;
let flowState = { filter: 'all', open: new Set(), tab: null, sig: '' };

const PREF_DEFAULT = { theme: 'system', showSystem: false, notify: false, interval: 3, compact: false };
let prefs = { ...PREF_DEFAULT };
try { prefs = { ...PREF_DEFAULT, ...JSON.parse(localStorage.getItem('cg-prefs') || '{}') }; } catch { }
const savePrefs = () => { try { localStorage.setItem('cg-prefs', JSON.stringify(prefs)); } catch { } };
function applyPrefs() {
  document.documentElement.dataset.theme = 'dark';
  document.body.classList.toggle('compact', !!prefs.compact);
}
applyPrefs();
fillIcons();

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
  .replace(/\[(HIGH|MEDIUM|LOW)\]|\b(HIGH|MEDIUM|LOW)\b/g, (m, a, b) => `<span class="sev ${a || b}">${a || b}</span>`)
  .replace(/\b(OBJECT|AGREE|ACCEPT|DEFEND)\b/g, '<span class="kw $1">$1</span>');
const cells = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
function cell(c) {
  const n = c.match(/^(\d{1,2})(?:\s*\/\s*10)?$/);
  if (n && +n[1] <= 10) {
    const v = +n[1];
    const c2 = v <= 4 ? 'var(--bad)' : v <= 6 ? 'var(--warn)' : 'var(--ok)';
    return `<span class="score">${v}<i style="--w:${v * 10}%;--c:${c2}"></i></span>`;
  }
  return inline(c);
}
function table(rows) {
  const body = rows.filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r));
  const [head, ...rest] = body;
  return `<div class="tablewrap"><table><thead><tr>${cells(head).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>`
    + `<tbody>${rest.map((r) => `<tr>${cells(r).map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function md(src) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const out = [];
  const isList = (l) => /^\s*([-*•]|\d+[.)])\s+/.test(l);
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { const n = Math.min(h[1].length + 1, 5); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^\s*\|/.test(l)) { const rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]); out.push(table(rows)); continue; }
    if (isList(l)) {
      const ordered = /^\s*\d/.test(l);
      const items = [];
      while (i < lines.length && (isList(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (isList(lines[i])) items.push(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, ''));
        else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    const para = [l]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*\|)/.test(lines[i]) && !isList(lines[i])) para.push(lines[i++]);
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('');
}

const avatar = (name, cls = '') => {
  const a = AGENTS[name];
  return a ? `<span class="mono ${cls}" style="--ac:${a.color}" title="${name} · ${a.role}">${name.slice(0, 2)}</span>` : `<span class="mono sys ${cls}" title="Workflow (código)">{}</span>`;
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const minutes = (s) => (s == null ? '' : s < 120 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
const secs = (ms) => (ms < 1000 ? '<1 s' : ms < 120000 ? `${Math.round(ms / 1000)} s` : `${(ms / 60000).toFixed(1).replace('.', ',')} min`);
const kfmt = (n) => (n == null ? '?' : n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(n));
const short = (m) => String(m || '?').replace(/^(qwen|google|models)\//, '');
const nomeModelo = (id) => CATALOGO[id]?.nome || short(id);
const verdictBadge = (v) => (v === 'APPROVED' ? `<span class="badge ok">${ic('check')}Aprovado</span>` : v === 'REVISE' ? '<span class="badge warn">Revisar</span>' : '');
const provTag = (e) => { const k = PROVEDOR[e] ? e : 'local'; return `<span class="sep"><i class="prov ${k}"></i>${PROVEDOR[k].nome}</span>`; };
const when = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');
const n8nTime = (s) => new Date(String(s).replace(' ', 'T') + (/Z$/.test(s) ? '' : 'Z')).getTime();
const setCrumb = (t) => { $('#crumb').textContent = t; document.title = t && t !== 'Nova auditoria' ? `${t} · CodeGuardian AI` : 'CodeGuardian AI'; };
const setEmpty = (on) => main.classList.toggle('is-empty', on);

function classify(etapa) {
  const e = String(etapa);
  let who = Object.keys(AGENTS).find((n) => new RegExp(`\\b${n}\\b`).test(e));
  if (!who) { const d = Object.keys(DIM).find((k) => e.startsWith(k)); if (d) who = DIM[d]; }
  if (!who && /Orchestrator/i.test(e)) who = 'ATLAS';
  if (!who && /^Report/i.test(e)) who = 'MAX';
  const phase = /plan/i.test(e) ? 'plan' : /round table|discussion/i.test(e) ? 'table' : /reply|conversation/i.test(e) ? 'reply'
    : /arbitrat/i.test(e) ? 'arb' : /report/i.test(e) ? 'report' : (/review.*round/i.test(e) || /REVIEW/.test(e)) ? 'check' : 'review';
  const system = /result/i.test(e);
  return { who: system ? null : who, phase, system };
}

function stopPoll() { clearInterval(poll); poll = null; }
function renderHello() {
  current = null;
  stopPoll();
  markActive();
  setEmpty(true);
  setCrumb('Nova auditoria');
  view.innerHTML = `<div class="hello">
    <div class="risco"></div>
    <h1>o que o time vai auditar?</h1>
    <p>Oito agentes analisam o planejamento e entregam um relatório de qualidade.</p>
  </div>`;
}

function renderAudit(a) {
  setEmpty(false);
  const r = a.result || {};
  const title = (String(r.output || '').match(/Quality Report:\s*(.+)/) || [])[1]?.trim() || (a.status === 'running' ? 'Auditoria em andamento' : 'Auditoria');
  setCrumb(title);
  const mods = a.modelos || r.modelos;
  const status = a.status === 'running' ? `<span class="badge run">Em andamento</span>` : a.status === 'error' ? `<span class="badge bad">${ic('alert')}Erro</span>` : verdictBadge(r.veredito);
  const hasFlow = !!(a.hasFlow || a.executionId);
  const meta = [
    provTag(a.engine || r.provedor),
    `<span>${when(a.startedAt)}</span>`,
    r.duracao_s ? `<span>${minutes(r.duracao_s)}</span>` : '',
  ].filter(Boolean).join('');
  const actions = [
    r.output ? `<button class="btn" id="copy">${ic('copy')}Copiar relatório</button>` : '',
    hasFlow ? `<a class="btn" href="/api/audits/${encodeURIComponent(a.id)}/evidence.md">${ic('download')}Evidências</a>` : '',
  ].join('');
  const head = `<header class="doc-head">
    <div class="doc-title"><h1>${esc(title)}</h1>${status}</div>
    <div class="doc-meta">${meta}</div>
    ${actions ? `<div class="doc-actions">${actions}</div>` : ''}
  </header>`;
  const long = (a.briefing || '').split('\n').length > 6 || (a.briefing || '').length > 600;
  const brief = `<div class="linha-voce"><section class="bolha"><div class="brief-text ${long ? 'clamp' : ''}" id="brief">${esc(a.briefing || '')}</div>${long ? '<button class="more" id="moreBrief">Mostrar o briefing inteiro</button>' : ''}</section></div>`;
  const steps = r.passos || [];
  const tab = flowState.tab || (a.status === 'running' || !r.output ? 'flow' : 'report');
  const tabs = [
    r.output ? ['report', 'Relatório', ''] : null,
    hasFlow ? ['flow', 'Fluxo dos agentes', ''] : null,
    !hasFlow && steps.length ? ['team', 'Conversa do time', steps.length] : null,
  ].filter(Boolean);
  const on = tabs.some((t) => t[0] === tab) ? tab : tabs[0]?.[0];
  let body;
  if (a.status === 'error' && !hasFlow) body = `<div class="panel err"><h3>A auditoria não terminou</h3><p>${esc(a.error || 'Erro desconhecido.')}</p></div>`;
  else if (!tabs.length) body = progressCard(a);
  else body = `${a.status === 'error' ? `<p class="errline">${esc(a.error || 'A auditoria não terminou.')}</p>` : ''}
    <nav class="tabs" role="tablist">${tabs.map(([k, l, n]) => `<button class="tab ${k === on ? 'on' : ''}" data-tab="${k}" role="tab" aria-selected="${k === on}">${l}${n ? `<small>${n}</small>` : ''}</button>`).join('')}</nav>
    ${r.output ? `<div class="md" data-pane="report" ${on === 'report' ? '' : 'hidden'}>${md(r.output)}</div>` : ''}
    ${hasFlow ? `<div data-pane="flow" ${on === 'flow' ? '' : 'hidden'}><div id="flow"><p class="note">Lendo o fluxo no banco do n8n…</p></div></div>` : ''}
    ${!hasFlow && steps.length ? `<div data-pane="team" ${on === 'team' ? '' : 'hidden'}>${thread(steps)}</div>` : ''}`;
  view.innerHTML = `<div class="doc">${brief}<div class="resposta"><div class="avatar" title="Time do CodeGuardian"></div><div class="corpo">${head}${body}</div></div></div>`;
  $('#moreBrief')?.addEventListener('click', (ev) => { $('#brief').classList.remove('clamp'); ev.target.remove(); });
  wireResult(a);
  if (hasFlow) refreshFlow(a.id, true);
}

function modelChips(m) {
  const esp = SPECIALISTS.filter((p) => m[p] && m[p] !== m.especialistas);
  return `<span class="mchip">${avatar('ATLAS', 'sm')}ATLAS <code>${esc(short(m.atlas))}</code></span>`
    + `<span class="mchip">${avatar('MAX', 'sm')}MAX <code>${esc(short(m.max))}</code></span>`
    + `<span class="mchip"><span class="stack">${SPECIALISTS.map((p) => avatar(p)).join('')}</span>Especialistas <code>${esc(short(m.especialistas))}</code></span>`
    + esp.map((p) => `<span class="mchip">${avatar(p, 'sm')}${p} <code>${esc(short(m[p]))}</code></span>`).join('');
}

function progressCard(a) {
  const el = (Date.now() - new Date(a.startedAt).getTime()) / 1000;
  let acc = 0;
  const items = PHASES.map((p) => {
    const start = acc; acc += p.sec;
    const state = el >= acc ? 'done' : el >= start ? 'now' : '';
    return `<li class="phase ${state}"><span class="lbl">${p.label}</span><span class="who">${p.who.map((n) => avatar(n, 'sm')).join('')}</span></li>`;
  }).join('');
  return `<div class="panel" id="progress">
    <div class="progress-head"><span class="pensando"><i></i><i></i><i></i><b>o time está trabalhando</b></span><span class="clock" data-start="${a.startedAt}">${mmss(el)}</span></div>
    <ul class="phases">${items}</ul>
    <p class="note">As fases acima são uma estimativa: a execução ainda não apareceu no banco do n8n. Assim que aparecer, você vê a entrada e a saída real de cada agente.</p>
  </div>`;
}

function thread(steps) {
  let last = '';
  return steps.map((s, i) => {
    const c = classify(s.etapa);
    const stage = c.phase !== last ? `<div class="stage">${STAGE_NAME[c.phase] || ''}</div>` : '';
    last = c.phase;
    const a = c.who && AGENTS[c.who];
    const long = String(s.texto).split('\n').length > 9;
    return `${stage}<div class="msg ${c.system ? 'sys' : ''}">${c.system ? avatar('') : avatar(c.who)}<div>
      <div class="head"><b>${c.system ? 'Workflow' : c.who || 'Agente'}</b><span>${c.system ? 'conferência em código' : a ? a.role : ''} · ${esc(s.etapa)}</span></div>
      <div class="body md ${long ? 'clamp' : ''}" data-i="${i}">${md(s.texto)}</div>${long ? `<button class="more" data-open="${i}">Ver tudo</button>` : ''}</div></div>`;
  }).join('');
}

async function refreshFlow(auditId, force = false) {
  let f;
  try { f = await api(`/api/audits/${encodeURIComponent(auditId)}/flow`); } catch (e) {
    const el = $('#flow'); if (el && force) el.innerHTML = `<p class="note">Não consegui ler o fluxo no banco do n8n: ${esc(e.message)}</p>`;
    return null;
  }
  const sig = `${f.id}:${f.status}:${f.passos.length}:${flowState.filter}`;
  const el = $('#flow');
  if (!el) return f;
  if (!force && sig === flowState.sig) return f;
  flowState.sig = sig;
  const y = view.scrollTop;
  el.innerHTML = flowHtml(f);
  wireFlow(el, f);
  view.scrollTop = y;
  return f;
}

function flowHtml(f) {
  const ag = f.passos.filter((p) => p.tipo === 'agente');
  const filt = flowState.filter;
  const count = (n) => ag.filter((p) => p.agente === n).length;
  const tIn = ag.reduce((s, p) => s + (p.tokens?.entrada || 0), 0), tOut = ag.reduce((s, p) => s + (p.tokens?.saida || 0), 0);
  const tempo = ag.reduce((s, p) => s + (p.ms || 0), 0);
  const bar = `<div class="agentbar" role="toolbar" aria-label="Filtrar por agente">
    <button class="achip ${filt === 'all' ? 'on' : ''}" data-f="all">Todos <small>${f.passos.length}</small></button>
    ${Object.keys(AGENTS).map((n) => `<button class="achip ${filt === n ? 'on' : ''}" data-f="${n}" ${count(n) ? '' : 'disabled'}>${avatar(n)}${n} <small>${count(n)}</small></button>`).join('')}
  </div>`;
  const stats = f.status === 'running' ? '<div class="fstats"><span class="live"><i></i>ao vivo</span></div>' : '';
  let intro = '';
  if (filt !== 'all') {
    const meus = ag.filter((p) => p.agente === filt);
    const mods = [...new Set(meus.map((p) => p.modelo).filter(Boolean))];
    intro = `<div class="agentcard">${avatar(filt, 'lg')}<div><b>${filt}</b> · ${AGENTS[filt].role}<br>
      <span class="meta">Modelo ${mods.map((m) => `<code>${esc(m)}</code>`).join(', ') || '?'} · ${meus.length} fala(s) · memória própria: <code>codeguardian-${esc(f.id)}-${filt.toLowerCase()}</code></span></div></div>
      ${f.sistemas[filt] ? `<details class="sys" ${prefs.showSystem ? 'open' : ''}><summary>Instruções de sistema ${DA(filt)} ${filt} (${kfmt(f.sistemas[filt].length)} caracteres, as mesmas em todas as falas)</summary><pre>${esc(f.sistemas[filt])}</pre></details>` : ''}`;
  }
  let fase = '';
  const parts = [];
  const visiveis = f.passos.filter((p) => filt === 'all' || p.agente === filt);
  for (let i = 0; i < visiveis.length; i++) {
    const p = visiveis[i];
    const fk = p.fase + (p.rodada != null && (p.fase === 'report' || p.fase === 'check') ? p.rodada : '');
    if (fk !== fase && STAGE[p.fase]) {
      fase = fk;
      parts.push(`<div class="stage">${STAGE[p.fase]}${p.rodada ? ` · correção ${p.rodada}` : ''}</div>`);
    }
    if (p.tipo === 'decisao') {
      const grupo = [p];
      while (visiveis[i + 1]?.tipo === 'decisao') grupo.push(visiveis[++i]);
      parts.push(`<div class="gates">${grupo.map((g) => `<span class="gate ${g.resposta ? 'yes' : 'no'}" title="Nó IF do n8n">${esc(gateLabel(g.pergunta))} <b>${g.resposta ? 'sim' : 'não'}</b></span>`).join('')}</div>`);
    } else parts.push(stepHtml(p, f));
  }
  const live = f.status === 'running' ? liveCard(f) : '';
  const fim = f.status !== 'running' && f.status !== 'success' ? `<div class="panel err" style="margin-top:12px"><h3>A execução parou: ${esc(f.status)}</h3>${f.erro ? `<p>${esc(f.erro)}</p>` : ''}</div>` : '';
  return `${bar}${stats}${intro}<div class="flow">${parts.join('')}${live}${fim}</div>`;
}
const gateLabel = (q) => q.replace(/ challenged\?$/, ' foi contestado?').replace('Conflicts left?', 'Sobrou conflito para o ATLAS?').replace('Stop?', 'Parar aqui?');

function stepHtml(p, f) {
  const key = `${p.no}#${p.execucao}`;
  const open = flowState.open.has(key) ? 'open' : '';
  if (p.tipo === 'entrada') {
    return `<details class="step code" data-k="${esc(key)}" ${open}><summary>${avatar('')}<span class="who"><b>Workflow</b><span>recebe o briefing${p.modelos ? ' e as configurações' : ''}</span></span><span class="preview">${esc(String(p.briefing || '').slice(0, 120))}…</span><span></span><span class="chev"></span></summary>
      <div class="io one"><section><h4>Briefing</h4><pre>${esc(p.briefing)}</pre>${p.modelos ? `<h4>Configurações desta execução</h4><pre>${esc(JSON.stringify({ provedor: p.provedor, modelos: p.modelos, max_rodadas: p.max_rodadas }, null, 2))}</pre>` : ''}</section></div></details>`;
  }
  if (p.tipo === 'codigo') {
    const desc = p.fase === 'check' ? `confere o relatório · ${p.veredito || ''}` : 'conferência em código';
    return `<details class="step code" data-k="${esc(key)}" ${open}><summary>${avatar('')}<span class="who"><b>Workflow</b><span>${esc(desc)} · ${esc(p.titulo)}</span></span><span class="preview">${esc(firstLine(p.texto))}</span><span></span><span class="chev"></span></summary>
      <div class="io one"><section><div class="md">${md(p.texto)}</div></section></div></details>`;
  }
  if (p.tipo === 'fim') {
    return `<div class="step end">${verdictBadge(p.veredito)} <span>Fim · ${minutes(p.duracao_s)} · ${p.rodadas} rodada(s) de correção</span></div>`;
  }
  const a = AGENTS[p.agente] || {};
  const mem = p.memoria || [];
  const preview = p.erro ? 'Erro: ' + p.erro : firstLine(p.saida);
  const kws = (String(p.saida || '').match(/^\s*[-*•]?\s*\**(OBJECT|AGREE|ACCEPT|DEFEND)\b[^\n]{0,40}/gim) || []).slice(0, 4)
    .map((l) => { const k = l.match(/OBJECT|AGREE|ACCEPT|DEFEND/i)[0].toUpperCase(); const alvo = (l.match(/\b(CLARA|TITO|BETO|VERA|TESSA|DUDA|ATLAS)\b/) || [])[1]; return `<span class="kw ${k}">${k}${alvo ? ' → ' + alvo : ''}</span>`; }).join('');
  return `<details class="step" data-k="${esc(key)}" data-agent="${p.agente}" style="--ac:${a.color}" ${open}>
    <summary>${avatar(p.agente)}<span class="who"><b>${p.agente}</b><span>${STEP_NAME[p.fase] || ''}${p.dimensao ? ' · ' + esc(p.dimensao) : ''}${p.rodada ? ' · correção ' + p.rodada : ''}</span></span>
      <span class="preview">${kws || esc(preview)}</span>
      <span class="facts"><span>${secs(p.ms)}</span></span>
      <span class="chev"></span></summary>
    <div class="io">
      <section class="in"><h4>Entrada</h4>
        ${f.sistemas[p.agente] ? `<details class="sys" ${prefs.showSystem ? 'open' : ''}><summary>Instruções de sistema (${kfmt(f.sistemas[p.agente].length)} caracteres)</summary><pre>${esc(f.sistemas[p.agente])}</pre></details>` : ''}
        ${mem.length ? `<div class="memory"><h5>Da memória ${DA(p.agente)} ${p.agente} (${mem.length} mensagens anteriores, sem reenviar)</h5>${mem.map((m) => `<details class="mm ${m.role === 'AI' ? 'ai' : ''}"><summary>${m.role === 'AI' ? p.agente + ' respondeu' : 'recebeu'} · ${esc(firstLine(m.text, 70))}</summary><pre>${esc(m.text)}</pre></details>`).join('')}</div>` : '<p class="nomem">Sem memória nesta etapa: é a primeira fala do agente.</p>'}
        <h5>Mensagem desta etapa</h5><pre class="msgin">${esc(p.mensagem)}</pre>
      </section>
      <section class="out"><h4>Saída</h4>${p.erro ? `<p class="errline">${esc(p.erro)}</p>` : ''}${p.pensamento ? `<details class="mm thought"><summary>Raciocínio ${DA(p.agente)} ${esc(p.agente)} antes de responder · o workflow não lê esta parte</summary><pre>${esc(p.pensamento)}</pre></details>` : ''}<div class="md">${md(p.saida)}</div>
        <p class="tech">modelo <code>${esc(p.modelo || '?')}</code> · ${kfmt(p.tokens?.entrada)} → ${kfmt(p.tokens?.saida)} tokens${p.tentativas > 1 ? ` · ${p.tentativas} tentativas` : ''} · temperatura ${p.temperatura ?? '?'} · nó <code>${esc(p.no)}</code></p></section>
    </div></details>`;
}
function firstLine(t, n = 140) {
  const l = String(t || '').split('\n').map((x) => x.replace(/[#*_`>|]/g, '').trim()).find((x) => x.length > 3) || '';
  return l.length > n ? l.slice(0, n) + '…' : l;
}
function liveCard(f) {
  const fim = Math.max(n8nTime(f.startedAt), ...f.passos.map((p) => (p.inicio || 0) + (p.ms || 0)));
  const prox = guessNext(f);
  return `<div class="step livecard" data-since="${fim}">${prox.agente ? avatar(prox.agente) : avatar('')}<span class="who"><b>${esc(prox.agente || 'Workflow')}</b><span>${esc(prox.texto)}</span></span><span class="dots"><i></i><i></i><i></i></span><span class="clock small" data-since="${fim}">0:00</span></div>`;
}
function guessNext(f) {
  if (f.proximo?.agente) return { agente: f.proximo.agente, texto: `${STEP_NAME[f.proximo.fase] || ''} · pensando…` };
  const ag = f.passos.filter((p) => p.tipo === 'agente');
  const gates = f.passos.filter((p) => p.tipo === 'decisao');
  const has = (fase, quem) => ag.some((p) => p.fase === fase && (!quem || p.agente === quem));
  const count = (fase) => ag.filter((p) => p.fase === fase).length;
  const after = (fase) => { const quem = ag.filter((p) => p.fase === fase).pop()?.agente; const i = SPECIALISTS.indexOf(quem); return i >= 0 && i < SPECIALISTS.length - 1 ? SPECIALISTS[i + 1] : null; };
  if (!ag.length) return { agente: 'ATLAS', texto: 'Plano · lendo o briefing…' };
  const stop = gates.filter((g) => g.pergunta === 'Stop?').pop();
  if (count('report') > count('check')) return { agente: 'ATLAS', texto: 'Revisão · conferindo o relatório…' };
  if (stop && !stop.resposta) return { agente: 'MAX', texto: 'Relatório · corrigindo o que o ATLAS pediu…' };
  if (has('report')) return { agente: null, texto: 'Conferindo a revisão em código…' };
  const conf = gates.find((g) => g.pergunta === 'Conflicts left?');
  if (conf) return conf.resposta && !has('arb') ? { agente: 'ATLAS', texto: 'Arbitragem · decidindo os conflitos…' } : { agente: 'MAX', texto: 'Relatório · escrevendo…' };
  const ch = gates.filter((g) => / challenged\?$/.test(g.pergunta));
  if (ch.length) {
    const vez = ch.find((g) => g.resposta && !has('reply', g.pergunta.split(' ')[0]));
    if (vez) return { agente: vez.pergunta.split(' ')[0], texto: 'Réplica · respondendo à objeção…' };
    return { agente: null, texto: ch.length < SPECIALISTS.length ? 'Vendo quem precisa responder…' : 'Conferindo as réplicas em código…' };
  }
  if (has('table')) { const p = after('table'); return p ? { agente: p, texto: 'Mesa redonda · lendo o canal do time…' } : { agente: null, texto: 'Conferindo a mesa redonda em código…' }; }
  if (has('review')) { const p = after('review'); return p ? { agente: p, texto: 'Parecer · analisando sozinho…' } : { agente: 'CLARA', texto: 'Mesa redonda · lendo o canal do time…' }; }
  return { agente: 'CLARA', texto: 'Parecer · analisando sozinho…' };
}

function wireFlow(el) {
  el.querySelectorAll('.achip').forEach((b) => b.addEventListener('click', () => { flowState.filter = b.dataset.f; refreshFlow(current, true); }));
  el.querySelectorAll('details.step').forEach((d) => d.addEventListener('toggle', () => { if (d.open) flowState.open.add(d.dataset.k); else flowState.open.delete(d.dataset.k); }));
}

function wireResult(a) {
  view.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
    flowState.tab = t.dataset.tab;
    view.querySelectorAll('.tab').forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
    view.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== t.dataset.tab; });
  }));
  view.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { view.querySelector(`[data-i="${b.dataset.open}"]`).classList.remove('clamp'); b.remove(); }));
  $('#copy')?.addEventListener('click', async (ev) => {
    const b = ev.currentTarget;
    try { await navigator.clipboard.writeText(a.result.output); b.innerHTML = `${ic('check')}Copiado`; } catch { b.textContent = 'Não foi possível copiar'; }
  });
  $('#download')?.addEventListener('click', () => {
    const blob = new Blob([a.result.roteiro_markdown || a.result.output], { type: 'text/markdown' });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `codeguardian-${a.id}.md` });
    link.click(); URL.revokeObjectURL(link.href);
  });
}

async function renderCompare() {
  current = 'compare';
  stopPoll();
  markActive();
  setEmpty(false);
  setCrumb('Comparar execuções');
  try { history.replaceState(null, '', '#compare'); } catch { }
  view.innerHTML = '<div class="doc wide"><p class="note">Lendo as execuções no banco do n8n…</p></div>';
  let rows = [];
  try { rows = await api('/api/compare'); } catch (e) { view.innerHTML = `<div class="doc"><div class="panel err"><h3>Não deu para comparar</h3><p>${esc(e.message)}</p></div></div>`; return; }
  const max = Math.max(...rows.map((r) => r.segundos || 0), 1);
  const papel = (r, k) => r.papeis[k] ? `<code>${esc(short(r.papeis[k].modelo))}</code><small>${r.papeis[k].chamadas}× · ${minutes(r.papeis[k].s)}</small>` : '-';
  view.innerHTML = `<div class="doc wide"><header class="doc-head"><div class="doc-title"><h1>Comparar execuções</h1></div>
      <div class="doc-meta"><span>Execuções que terminaram com sucesso, lidas do banco do n8n. Clique numa execução para ver cada agente.</span></div></header>
    <div class="md"><div class="tablewrap"><table class="cmp"><thead><tr>
      <th>Execução</th><th>Provedor</th><th>ATLAS</th><th>Especialistas</th><th>MAX</th><th>Duração</th><th>Chamadas</th><th>Tokens (entrada → saída)</th><th>Conversa</th><th>Barrados pelo código</th><th>Veredito</th></tr></thead><tbody>
      ${rows.map((r) => `<tr>
        <td><button class="linkbtn" data-open="${esc(r.abrir || 'exec-' + r.execucao)}">#${r.execucao}</button><small>${when(r.inicio)}</small></td>
        <td><span class="eng"><i class="prov ${PROVEDOR[r.engine] ? r.engine : 'local'}"></i>${(PROVEDOR[r.engine] || PROVEDOR.local).nome}</span></td><td>${papel(r, 'ATLAS')}</td><td>${papel(r, 'specialists')}</td><td>${papel(r, 'MAX')}</td>
        <td><span class="dur"><i style="--w:${Math.round(((r.segundos || 0) / max) * 100)}%"></i>${minutes(r.segundos)}</span></td>
        <td>${r.chamadas}</td><td>${kfmt(r.tokens_entrada)} → ${kfmt(r.tokens_saida)}</td>
        <td class="conv"><small>${r.falas_no_canal} falas no canal · ${r.replicas} réplica(s) · ${r.aceitas} aceita(s) · ${r.conflitos} conflito(s)${r.arbitragem ? ' · ATLAS arbitrou' : ''}</small></td>
        <td>${r.descartes_codigo}</td><td>${verdictBadge(r.veredito)}<small>${r.correcoes ?? 0} correção</small></td></tr>`).join('')}
    </tbody></table></div></div>
    <p class="note">"Barrados pelo código": falas e achados descartados pelas conferências do workflow (cópia, objeção sem citação, objeção repetida, lei inventada).</p></div>`;
  view.querySelectorAll('.linkbtn[data-open]').forEach((b) => b.addEventListener('click', () => openAudit(b.dataset.open)));
}

async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

function grupoData(iso) {
  if (!iso) return 'Mais antigas';
  const d = new Date(iso); const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dia = new Date(d); dia.setHours(0, 0, 0, 0);
  const dif = Math.round((hoje - dia) / 86400000);
  return dif <= 0 ? 'Hoje' : dif === 1 ? 'Ontem' : dif < 7 ? 'Últimos 7 dias' : 'Mais antigas';
}
async function loadHistory() {
  let list = [];
  try { list = await api('/api/audits'); } catch { }
  const h = $('#history');
  if (!list.length) { h.innerHTML = '<p class="hempty">Nenhuma auditoria ainda.</p>'; markActive(); return; }
  h.innerHTML = '<div class="hgroup">Recentes</div>' + list.map((a) => {
    const estado = a.status === 'running' ? '<i class="hdot run" title="Em andamento"></i>' : a.status === 'error' ? '<i class="hdot err" title="Parou com erro"></i>' : '';
    return `<button class="hitem" data-id="${esc(a.id)}" title="${esc(a.title || 'Auditoria')} · ${when(a.startedAt)}"><span class="t">${esc(a.title || 'Auditoria')}</span>${estado}</button>`;
  }).join('');
  h.querySelectorAll('.hitem').forEach((b) => b.addEventListener('click', () => { openAudit(b.dataset.id); $('#side').classList.remove('open'); }));
  markActive();
}
function markActive() {
  document.querySelectorAll('.hitem').forEach((b) => b.classList.toggle('active', b.dataset.id === current));
  $('#openCompare').classList.toggle('active', current === 'compare');
}

async function openAudit(id) {
  stopPoll();
  if (current !== id) flowState = { filter: 'all', open: new Set(), tab: null, sig: '' };
  current = id;
  markActive();
  try { history.replaceState(null, '', '#' + id); } catch { }
  let a;
  try { a = await api(`/api/audits/${encodeURIComponent(id)}`); } catch (e) { setEmpty(false); view.innerHTML = `<div class="doc"><div class="panel err"><h3>Não encontrei esta auditoria</h3><p>${esc(e.message)}</p></div></div>`; return; }
  if (current !== id) return;
  renderAudit(a);
  if (a.status === 'running') watch(id, a);
}
function watch(id, a0) {
  let last = a0;
  poll = setInterval(async () => {
    if (current !== id) return stopPoll();
    const b = await api(`/api/audits/${encodeURIComponent(id)}`).catch(() => null);
    if (!b) return;
    if (b.status !== 'running') { stopPoll(); flowState.sig = ''; renderAudit(b); loadHistory(); notifyDone(b); return; }
    if (b.executionId && !last.executionId) { renderAudit(b); last = b; return; }
    last = b;
    if (b.executionId) refreshFlow(id);
    else { const c = $('#progress'); if (c) c.outerHTML = progressCard(b); }
  }, Math.max(2, Number(prefs.interval) || 3) * 1000);
}
function notifyDone(a) {
  if (!prefs.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const v = a.result?.veredito;
  try { new Notification('CodeGuardian: a auditoria terminou', { body: a.status === 'done' ? `Veredito: ${v === 'APPROVED' ? 'aprovado' : 'revisar'} · ${minutes(a.result?.duracao_s)}` : 'A auditoria parou com erro.', icon: 'shield.svg' }); } catch { }
}

async function health() {
  try {
    const h = await api('/api/health');
    lastHealth = h;
    document.querySelectorAll('.side-status .dot').forEach((d) => { d.className = 'dot ' + (h[d.dataset.k] ? 'on' : 'off'); });
    return h;
  } catch {
    lastHealth = null;
    document.querySelectorAll('.side-status .dot').forEach((d) => { d.className = 'dot off'; });
    return null;
  }
}

/* Escolha do modelo (menu do compositor) */
const menu = $('#modelMenu');
const modelBtn = $('#modelBtn');
const soEspecialistas = (m = {}) => SPECIALISTS.some((p) => m[p] && m[p] !== m.especialistas);
function rotuloModelos(engine, m = {}) {
  if (soEspecialistas(m)) return 'modelos por agente';
  if (m.atlas === m.max && m.max === m.especialistas) return nomeModelo(m.atlas);
  if (m.atlas === m.max) return `${nomeModelo(m.atlas)} + ${nomeModelo(m.especialistas).replace(/^Qwen3\.5 /, '')}`;
  return 'modelos por papel';
}
function updateRunCfg() {
  if (!config) { $('#modelLabel').textContent = 'Modelo'; $('#modelProv').className = 'prov'; $('#hint').textContent = ''; return; }
  const e = config.engine;
  const m = config.modelos[e] || {};
  $('#modelProv').className = `prov ${PROVEDOR[e] ? e : 'local'}`;
  $('#modelLabel').textContent = `${(PROVEDOR[e] || PROVEDOR.local).nome} · ${rotuloModelos(e, m)}`;
  $('#hint').textContent = '';
}
function itensDoProvedor(e) {
  const lista = e === 'local' ? [...new Set([...Object.keys(CATALOGO).filter((k) => k.startsWith('qwen/')), ...(modelsAvail.local || [])])] : (modelsAvail[e] || []);
  const ordenada = [...lista].sort((a, b) => (CATALOGO[b]?.rec ? 1 : 0) - (CATALOGO[a]?.rec ? 1 : 0));
  const itens = ordenada.map((id) => ({ id, ...(CATALOGO[id] || { nome: short(id), desc: e === 'local' ? 'Detectado no LM Studio.' : '' }), modelos: { atlas: id, max: id, especialistas: id } }));
  return e === 'local' ? [{ id: 'preset:pc', ...PRESET_PC }, ...itens] : itens;
}
const mesmo = (a = {}, b = {}) => a.atlas === b.atlas && a.max === b.max && a.especialistas === b.especialistas && !soEspecialistas(a);
function renderMenu() {
  const ativo = config?.engine;
  const atual = config?.modelos?.[ativo] || {};
  const grupos = ['groq', 'gemini', 'local'].map((e) => {
    const itens = itensDoProvedor(e);
    return `<div class="menu-group" role="group" aria-label="${PROVEDOR[e].nome}">
      <div class="menu-group-head"><i class="prov ${e}"></i>${PROVEDOR[e].nome}</div>
      ${itens.map((it) => {
        const marcado = ativo === e && mesmo(atual, it.modelos);
        const titulo = it.id.startsWith('preset:') ? Object.entries(it.modelos).map(([k, v]) => `${k}: ${v}`).join(' · ') : it.id;
        return `<button class="menu-item" role="menuitemradio" aria-checked="${marcado}" data-engine="${e}" data-id="${esc(it.id)}" title="${esc(titulo)}">
          <b>${esc(it.nome)}</b><span class="mi-check">${ic('check')}</span></button>`;
      }).join('')}</div>`;
  }).join('');
  menu.innerHTML = `${grupos}
    <form class="menu-custom" id="customModel"><input id="customId" placeholder="Outro modelo (ID)" autocomplete="off" spellcheck="false" aria-label="ID de outro modelo"><button class="btn" type="submit">Usar</button></form>
    <div class="menu-foot"><button class="linkbtn" type="button" id="perRole">Modelo por agente</button></div>`;
  menu.querySelectorAll('.menu-item').forEach((b) => b.addEventListener('click', () => {
    const e = b.dataset.engine; const it = itensDoProvedor(e).find((x) => x.id === b.dataset.id);
    if (it) aplicarModelo(e, { ...it.modelos });
  }));
  $('#customModel').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const id = $('#customId').value.trim();
    if (id) aplicarModelo(ativo || 'local', { atlas: id, max: id, especialistas: id });
  });
  $('#perRole').addEventListener('click', () => { fecharMenu(); openSettings('modelos'); });
}
async function aplicarModelo(engine, modelos) {
  if (!config) return;
  const antes = JSON.parse(JSON.stringify(config));
  config.engine = engine;
  config.modelos = { ...config.modelos, [engine]: modelos };
  updateRunCfg();
  fecharMenu();
  try {
    config = { ...config, ...(await api('/api/config', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ engine, max_rodadas: config.max_rodadas, modelos: config.modelos }) })) };
    updateRunCfg();
  } catch (err) { config = antes; updateRunCfg(); alert('Não salvou o modelo: ' + err.message); }
}
function abrirMenu() {
  if (!config) return;
  renderMenu();
  menu.hidden = false;
  const r = modelBtn.getBoundingClientRect();
  const acima = r.top > window.innerHeight - r.bottom;
  menu.style.maxHeight = `${Math.min(560, (acima ? r.top : window.innerHeight - r.bottom) - 18)}px`;
  menu.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - menu.offsetWidth - 12))}px`;
  if (acima) { menu.style.top = ''; menu.style.bottom = `${window.innerHeight - r.top + 6}px`; menu.style.transformOrigin = 'bottom left'; }
  else { menu.style.bottom = ''; menu.style.top = `${r.bottom + 6}px`; menu.style.transformOrigin = 'top left'; }
  modelBtn.setAttribute('aria-expanded', 'true');
  (menu.querySelector('.menu-item[aria-checked="true"]') || menu.querySelector('.menu-item'))?.focus();
}
function fecharMenu() { menu.hidden = true; modelBtn.setAttribute('aria-expanded', 'false'); }
modelBtn.addEventListener('click', async () => {
  if (!menu.hidden) return fecharMenu();
  if (!config) await loadConfig();
  abrirMenu();
});
document.addEventListener('mousedown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !modelBtn.contains(e.target)) fecharMenu(); });
menu.addEventListener('keydown', (e) => {
  const itens = [...menu.querySelectorAll('.menu-item')];
  const i = itens.indexOf(document.activeElement);
  if (e.key === 'Escape') { fecharMenu(); modelBtn.focus(); }
  else if (e.key === 'ArrowDown' && i >= 0) { e.preventDefault(); itens[(i + 1) % itens.length].focus(); }
  else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); itens[(i - 1 + itens.length) % itens.length].focus(); }
});
window.addEventListener('resize', fecharMenu);

/* Configurações */
const dlg = $('#settings');
const form = $('#settingsForm');
let draft = null;
async function loadConfig() {
  try { config = await api('/api/config'); } catch { config = null; }
  try { modelsAvail = await api('/api/models'); } catch { }
  updateRunCfg();
}
function infoModelo(id) {
  const c = CATALOGO[id];
  if (!id) return '';
  return c ? `${c.nome}${c.desc ? ` · ${c.desc}` : ''}` : 'Modelo fora da lista testada: confira o ID no provedor.';
}
function atualizarInfos() { form.querySelectorAll('.role-info').forEach((s) => { s.textContent = infoModelo(form.elements[s.dataset.for]?.value.trim()); }); }
function fillModels(engine) {
  const m = draft.modelos[engine] || {};
  const lista = engine === 'local' ? [...new Set([...Object.keys(CATALOGO).filter((k) => k.startsWith('qwen/')), ...(modelsAvail.local || [])])] : (modelsAvail[engine] || []);
  $('#modelList').innerHTML = lista.map((x) => `<option value="${esc(x)}">${esc(CATALOGO[x]?.nome || '')}</option>`).join('');
  $('#modelsFor').textContent = `em ${(PROVEDOR[engine] || PROVEDOR.local).nome}`;
  for (const k of ['atlas', 'max', 'especialistas']) form.elements[k].value = m[k] || '';
  $('#perAgent').innerHTML = SPECIALISTS.map((p) => `<label class="role"><span class="role-name">${avatar(p, 'sm')}${p}</span><input name="ag_${p}" list="modelList" autocomplete="off" spellcheck="false" placeholder="${esc(short(m.especialistas))}" value="${esc(m[p] || '')}"></label>`).join('');
  atualizarInfos();
}
function readModels(engine) {
  const m = { atlas: form.elements.atlas.value.trim(), max: form.elements.max.value.trim(), especialistas: form.elements.especialistas.value.trim() };
  for (const p of SPECIALISTS) { const v = form.elements['ag_' + p]?.value.trim(); if (v) m[p] = v; }
  draft.modelos[engine] = m;
}
function mostrarSecao(sec) {
  form.querySelectorAll('.dlg-nav button').forEach((b) => b.classList.toggle('on', b.dataset.sec === sec));
  form.querySelectorAll('.dlg-content > section').forEach((s) => { s.hidden = s.dataset.sec !== sec; });
}
async function openSettings(sec = 'modelos') {
  fecharMenu();
  await loadConfig();
  if (!config) { alert('O servidor da página não respondeu.'); return; }
  draft = JSON.parse(JSON.stringify(config));
  form.elements.engine.value = draft.engine;
  fillModels(draft.engine);
  form.elements.max_rodadas.value = String(draft.max_rodadas);
  form.elements.showSystem.checked = !!prefs.showSystem;
  form.elements.notify.checked = !!prefs.notify;
  form.elements.interval.value = String(prefs.interval);
  form.elements.compact.checked = !!prefs.compact;
  mostrarSecao(sec);
  const h = await health();
  $('#conn').innerHTML = h ? [
    ['n8n', h.n8n, h.n8nUrl], ['LM Studio', h.lmstudio, h.lmstudioUrl], ['Banco do n8n', h.db, h.dbPath],
  ].map(([n, ok, d]) => `<li><i class="dot ${ok ? 'on' : 'off'}"></i><b>${n}</b><code>${esc(d)}</code><span class="state ${ok ? 'on' : 'off'}">${ok ? 'Conectado' : 'Fora do ar'}</span></li>`).join('') : '<li><i class="dot off"></i><b>Servidor da página</b><span></span><span class="state off">Fora do ar</span></li>';
  dlg.showModal();
}
$('#roleAtlas').innerHTML = `${avatar('ATLAS', 'sm')}ATLAS`;
$('#roleMax').innerHTML = `${avatar('MAX', 'sm')}MAX`;
$('#roleEsp').innerHTML = `<span class="stack">${SPECIALISTS.map((p) => avatar(p)).join('')}</span>Especialistas`;
form.querySelectorAll('.dlg-nav button').forEach((b) => b.addEventListener('click', () => mostrarSecao(b.dataset.sec)));
form.addEventListener('input', (e) => { if (['atlas', 'max', 'especialistas'].includes(e.target.name)) atualizarInfos(); });
form.addEventListener('change', (e) => {
  if (e.target.name === 'engine') { readModels(draft.engine); draft.engine = e.target.value; fillModels(draft.engine); }
  if (e.target.name === 'compact') { prefs.compact = e.target.checked; applyPrefs(); }
});
$('#saveSettings').addEventListener('click', async (e) => {
  e.preventDefault();
  readModels(draft.engine);
  draft.max_rodadas = Number(form.elements.max_rodadas.value);
  prefs.showSystem = form.elements.showSystem.checked;
  prefs.interval = Number(form.elements.interval.value);
  prefs.notify = form.elements.notify.checked;
  prefs.compact = form.elements.compact.checked;
  if (prefs.notify && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { } }
  savePrefs();
  try { config = { ...config, ...(await api('/api/config', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ engine: draft.engine, max_rodadas: draft.max_rodadas, modelos: draft.modelos }) })) }; } catch (err) { alert('Não salvou: ' + err.message); return; }
  updateRunCfg();
  dlg.close();
  if (current && current !== 'compare') { flowState.sig = ''; const id = current; current = null; openAudit(id); }
});
dlg.addEventListener('close', () => {
  try { prefs = { ...PREF_DEFAULT, ...JSON.parse(localStorage.getItem('cg-prefs') || '{}') }; } catch { }
  applyPrefs();
});

/* Compositor */
const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, window.innerHeight * 0.4) + 'px'; $('#send').disabled = input.value.trim().length < 40; };
input.addEventListener('input', grow);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#composer').requestSubmit(); });
document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', async () => {
  try { const { briefing } = await api(`/api/sample?nome=${b.dataset.sample}`); input.value = briefing; grow(); input.focus(); input.setSelectionRange(0, 0); input.scrollTop = 0; } catch { }
}));
$('#openSettings').addEventListener('click', () => openSettings('modelos'));
$('#openCompare').addEventListener('click', () => { renderCompare(); $('#side').classList.remove('open'); });
$('#composer').addEventListener('submit', async (e) => {
  e.preventDefault();
  const briefing = input.value.trim();
  if (briefing.length < 40) return;
  $('#send').disabled = true;
  try {
    const { id } = await api('/api/audits', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ briefing, engine: config?.engine, modelos: config?.modelos?.[config?.engine], max_rodadas: config?.max_rodadas }) });
    input.value = ''; grow();
    await loadHistory();
    openAudit(id);
  } catch (err) {
    setEmpty(false);
    view.innerHTML = `<div class="doc"><div class="panel err"><h3>Não deu para começar</h3><p>${esc(err.message)}</p></div></div>`;
  }
});
const novaAuditoria = (e) => { e?.preventDefault(); try { history.replaceState(null, '', location.pathname); } catch { } renderHello(); input.focus(); $('#side').classList.remove('open'); };
$('#newAudit').addEventListener('click', novaAuditoria);
$('#brand').addEventListener('click', novaAuditoria);
$('#openSide').addEventListener('click', () => $('#side').classList.add('open'));
$('#closeSide').addEventListener('click', () => $('#side').classList.remove('open'));

setInterval(() => {
  document.querySelectorAll('.clock[data-start]').forEach((c) => { c.textContent = mmss((Date.now() - new Date(c.dataset.start).getTime()) / 1000); });
  document.querySelectorAll('.clock[data-since]').forEach((c) => { c.textContent = mmss(Math.max(0, Date.now() - Number(c.dataset.since)) / 1000); });
}, 1000);
setInterval(loadHistory, 15000);
window.addEventListener('hashchange', () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) renderHello(); else if (id === 'compare') { if (current !== 'compare') renderCompare(); } else if (id !== current) openAudit(id);
});

grow();
loadConfig();
loadHistory().then(() => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id === 'compare') renderCompare(); else if (id) openAudit(id); else renderHello();
});
health();
setInterval(health, 15000);
