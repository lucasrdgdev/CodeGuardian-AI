const AGENTS = {
  ATLAS: { role: 'Orquestrador', color: '#2f55d4' },
  CLARA: { role: 'Requisitos', color: '#c2255c' },
  TITO: { role: 'Arquitetura', color: '#d9480f' },
  BETO: { role: 'Boas práticas', color: '#2b8a3e' },
  VERA: { role: 'Segurança', color: '#862e9c' },
  TESSA: { role: 'Testes', color: '#0b7285' },
  DUDA: { role: 'DevOps', color: '#a87b00' },
  MAX: { role: 'Relatório', color: '#495057' },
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
  { key: 'check', label: 'ATLAS revisa e aprova', who: ['ATLAS'], sec: 220 },
];
const STAGE = {
  input: 'Entrada · o briefing chega', plan: '1 · ATLAS planeja', review: '2 · Pareceres · cada um sozinho', table: '3 · Mesa redonda · o time discute',
  reply: '4 · Réplicas · só quem foi contestado', arb: '5 · ATLAS decide o que sobrou', report: '6 · MAX escreve', check: '6 · ATLAS revisa', end: 'Fim',
};
const STEP_NAME = { plan: 'Plano', review: 'Parecer', table: 'Mesa redonda', reply: 'Réplica', arb: 'Arbitragem', report: 'Relatório', check: 'Revisão' };
const STAGE_NAME = { plan: 'Plano', review: 'Pareceres', table: 'Mesa redonda', reply: 'Réplicas', arb: 'Arbitragem', report: 'Relatório', check: 'Revisão' };

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const input = $('#input');
let current = null;
let poll = null;
let config = null;
let modelsAvail = { local: [], gemini: [] };
let flowState = { filter: 'all', open: new Set(), tab: null, sig: '' };

const PREF_DEFAULT = { theme: 'system', showSystem: false, notify: false, interval: 3, compact: false };
let prefs = { ...PREF_DEFAULT };
try { prefs = { ...PREF_DEFAULT, ...JSON.parse(localStorage.getItem('cg-prefs') || '{}') }; } catch { }
const savePrefs = () => { try { localStorage.setItem('cg-prefs', JSON.stringify(prefs)); } catch { } };
function applyPrefs() {
  if (prefs.theme === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = prefs.theme;
  document.body.classList.toggle('compact', !!prefs.compact);
}
applyPrefs();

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
  return a ? `<span class="av ${cls}" style="background:${a.color}" title="${name} · ${a.role}">${name.slice(0, 2)}</span>` : `<span class="av sys ${cls}" title="Workflow (código)">{}</span>`;
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const minutes = (s) => (s == null ? '' : s < 120 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
const secs = (ms) => (ms < 1000 ? '<1 s' : ms < 120000 ? `${Math.round(ms / 1000)} s` : `${(ms / 60000).toFixed(1).replace('.', ',')} min`);
const kfmt = (n) => (n == null ? '?' : n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(n));
const short = (m) => String(m || '?').replace(/^(qwen|google|models)\//, '');
const verdictPill = (v) => (v === 'APPROVED' ? '<span class="pill ok">✓ Aprovado</span>' : v === 'REVISE' ? '<span class="pill warn">Revisar</span>' : '');
const engineTag = (e) => (e === 'gemini' ? '<span class="tag gem">Gemini</span>' : e === 'groq' ? '<span class="tag grq">Groq</span>' : '<span class="tag loc">Local</span>');
const MOTOR = { local: 'Local', gemini: 'Gemini', groq: 'Groq' };
const DICA = { local: '100% local · n8n + LM Studio · 10 a 40 min', gemini: 'API do Gemini · cerca de 3 a 8 min', groq: 'API do Groq · cerca de 1 a 3 min' };
const ONDE = { local: '· LM Studio', gemini: '· Gemini', groq: '· Groq' };
const when = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const n8nTime = (s) => new Date(String(s).replace(' ', 'T') + (/Z$/.test(s) ? '' : 'Z')).getTime();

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
  view.innerHTML = `<div class="wrap hello">
    <img src="shield.svg" alt="">
    <h1>O que vamos auditar hoje?</h1>
    <p>Cole o briefing de um sistema que ainda está no papel. Oito agentes de QA analisam, discutem entre si e entregam um relatório de qualidade. Nenhum deles escreve código.</p>
    <div class="team">${Object.keys(AGENTS).map((n) => `<div class="member">${avatar(n, 'lg')}<b>${n}</b>${AGENTS[n].role}</div>`).join('')}</div>
    <p class="hello-flow">Você acompanha <b>a entrada e a saída de cada agente</b>, em cada rodada, enquanto o time trabalha.</p>
  </div>`;
}

function renderAudit(a) {
  const r = a.result || {};
  const title = (String(r.output || '').match(/Quality Report:\s*(.+)/) || [])[1] || (a.status === 'running' ? 'Auditoria em andamento' : 'Auditoria');
  const mods = a.modelos || r.modelos;
  const head = `<div class="title"><h2>${esc(title)}</h2>
    ${a.status === 'running' ? '<span class="pill run">Em andamento</span>' : a.status === 'error' ? '<span class="pill bad">Erro</span>' : verdictPill(r.veredito)}
    ${engineTag(a.engine || r.provedor)}
    <span class="meta">${when(a.startedAt)}${r.duracao_s ? ' · ' + minutes(r.duracao_s) : ''}${r.rodadas ? ' · ' + r.rodadas + ' correção' : ''}${a.executionId ? ' · execução ' + esc(a.executionId) + ' do n8n' : ''}${a.source && a.source !== 'front-end' ? ' · ' + esc(a.source) : ''}</span></div>
    ${mods ? `<div class="models">${modelChips(mods)}</div>` : ''}`;
  const long = (a.briefing || '').split('\n').length > 6;
  const user = `<div class="user"><div><div class="bubble ${long ? 'clamp' : ''}" id="brief">${esc(a.briefing || '')}</div>${long ? '<button class="more" id="moreBrief">Mostrar o briefing inteiro</button>' : ''}</div></div>`;
  const hasFlow = !!(a.hasFlow || a.executionId);
  const steps = r.passos || [];
  const tab = flowState.tab || (a.status === 'running' || !r.output ? 'flow' : 'report');
  const tabs = [
    r.output ? ['report', 'Relatório'] : null,
    hasFlow ? ['flow', 'Fluxo · entrada e saída de cada agente'] : null,
    !hasFlow && steps.length ? ['team', `Conversa do time (${steps.length})`] : null,
  ].filter(Boolean);
  const on = tabs.some((t) => t[0] === tab) ? tab : tabs[0]?.[0];
  let body;
  if (a.status === 'error' && !hasFlow) body = `<div class="card err"><h3>A auditoria não terminou</h3><p>${esc(a.error || 'Erro desconhecido.')}</p></div>`;
  else if (!tabs.length) body = progressCard(a);
  else body = `<div class="card">
    ${a.status === 'error' ? `<p class="errline">${esc(a.error || 'A auditoria não terminou.')}</p>` : ''}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab ${k === on ? 'on' : ''}" data-tab="${k}" role="tab">${l}</button>`).join('')}</div>
    ${r.output ? `<div class="md" data-pane="report" ${on === 'report' ? '' : 'hidden'}>${md(r.output)}</div>` : ''}
    ${hasFlow ? `<div data-pane="flow" ${on === 'flow' ? '' : 'hidden'}><div id="flow"><p class="note">Lendo o fluxo no banco do n8n…</p></div></div>` : ''}
    ${!hasFlow && steps.length ? `<div data-pane="team" ${on === 'team' ? '' : 'hidden'}>${thread(steps)}</div>` : ''}
    <div class="actions">
      ${r.output ? '<button class="ghost" id="copy">Copiar relatório</button>' : ''}
      ${r.roteiro_markdown ? '<button class="ghost" id="download">Baixar o roteiro (.md)</button>' : ''}
      ${hasFlow ? `<a class="ghost" href="/api/audits/${encodeURIComponent(a.id)}/evidence.md">Baixar evidências: entrada e saída de cada agente (.md)</a>` : ''}
    </div>
  </div>`;
  view.innerHTML = `<div class="wrap">${head}${user}<div class="bot"><img class="av cg" src="shield.svg" alt="">${body}</div></div>`;
  $('#moreBrief')?.addEventListener('click', (ev) => { $('#brief').classList.remove('clamp'); ev.target.remove(); });
  wireResult(a);
  if (hasFlow) refreshFlow(a.id, true);
}

function modelChips(m) {
  const esp = SPECIALISTS.filter((p) => m[p] && m[p] !== m.especialistas);
  return `<span class="mchip">${avatar('ATLAS')}ATLAS <code>${esc(short(m.atlas))}</code></span>`
    + `<span class="mchip">${avatar('MAX')}MAX <code>${esc(short(m.max))}</code></span>`
    + `<span class="mchip"><span class="stack">${SPECIALISTS.map((p) => avatar(p)).join('')}</span>especialistas <code>${esc(short(m.especialistas))}</code></span>`
    + esp.map((p) => `<span class="mchip">${avatar(p)}${p} <code>${esc(short(m[p]))}</code></span>`).join('');
}

function progressCard(a) {
  const el = (Date.now() - new Date(a.startedAt).getTime()) / 1000;
  let acc = 0;
  const items = PHASES.map((p) => {
    const start = acc; acc += p.sec;
    const state = el >= acc ? 'done' : el >= start ? 'now' : '';
    return `<li class="phase ${state}"><span class="ic">${state === 'done' ? '✓' : ''}</span><span>${p.label}</span><span class="who">${p.who.map((n) => avatar(n)).join('')}</span></li>`;
  }).join('');
  return `<div class="card" id="progress">
    <div class="title" style="margin:0"><b>O time está trabalhando</b><span class="clock" data-start="${a.startedAt}">${mmss(el)}</span></div>
    <ul class="phases">${items}</ul>
    <p class="note">Ainda não achei esta execução no banco do n8n, então as fases acima são uma estimativa. Assim que ela aparecer, você vê a entrada e a saída real de cada agente.</p>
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
  if (!force && sig === flowState.sig) { tickLive(f); return f; }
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
  const stats = `<div class="fstats"><span><b>${ag.length}</b> chamadas de modelo</span><span><b>${kfmt(tIn)}</b> tokens de entrada</span><span><b>${kfmt(tOut)}</b> de saída</span><span><b>${secs(tempo)}</b> nos modelos</span>${f.status === 'running' ? '<span class="live"><i></i>ao vivo</span>' : ''}</div>`;
  let intro = '';
  if (filt !== 'all') {
    const meus = ag.filter((p) => p.agente === filt);
    const mods = [...new Set(meus.map((p) => p.modelo).filter(Boolean))];
    intro = `<div class="agentcard">${avatar(filt, 'lg')}<div><b>${filt}</b> · ${AGENTS[filt].role}<br>
      <span class="meta">Modelo ${mods.map((m) => `<code>${esc(m)}</code>`).join(', ') || '?'} · ${meus.length} fala(s) · memória própria: <code>codeguardian-${esc(f.id)}-${filt.toLowerCase()}</code></span></div></div>
      ${f.sistemas[filt] ? `<details class="sys" ${prefs.showSystem ? 'open' : ''}><summary>Instruções do sistema ${DA(filt)} ${filt} (${kfmt(f.sistemas[filt].length)} caracteres, as mesmas em todas as falas)</summary><pre>${esc(f.sistemas[filt])}</pre></details>` : ''}`;
  }
  let fase = '';
  const parts = [];
  const visiveis = f.passos.filter((p) => filt === 'all' || p.agente === filt);
  for (let i = 0; i < visiveis.length; i++) {
    const p = visiveis[i];
    const fk = p.fase + (p.rodada != null && (p.fase === 'report' || p.fase === 'check') ? p.rodada : '');
    if (fk !== fase && STAGE[p.fase]) {
      fase = fk;
      parts.push(`<div class="stage">${STAGE[p.fase]}${p.rodada ? ` · rodada de correção ${p.rodada}` : p.fase === 'report' || p.fase === 'check' ? ' · rodada 0' : ''}</div>`);
    }
    if (p.tipo === 'decisao') {
      const grupo = [p];
      while (visiveis[i + 1]?.tipo === 'decisao') grupo.push(visiveis[++i]);
      parts.push(`<div class="gates">${grupo.map((g) => `<span class="gate ${g.resposta ? 'yes' : 'no'}" title="Nó IF do n8n">◇ ${esc(gateLabel(g.pergunta))} <b>${g.resposta ? 'sim' : 'não'}</b></span>`).join('')}</div>`);
    } else parts.push(stepHtml(p, f));
  }
  const live = f.status === 'running' ? liveCard(f) : '';
  const fim = f.status !== 'running' && f.status !== 'success' ? `<div class="card err slim"><b>A execução parou: ${esc(f.status)}</b>${f.erro ? `<p>${esc(f.erro)}</p>` : ''}</div>` : '';
  return `${bar}${stats}${intro}<div class="flow">${parts.join('')}${live}${fim}</div>`;
}
const gateLabel = (q) => q.replace(/ challenged\?$/, ' foi contestado?').replace('Conflicts left?', 'Sobrou conflito para o ATLAS?').replace('Stop?', 'Parar aqui?');

function stepHtml(p, f) {
  const key = `${p.no}#${p.execucao}`;
  const open = flowState.open.has(key) ? 'open' : '';
  if (p.tipo === 'entrada') {
    return `<details class="step code" data-k="${esc(key)}" ${open}><summary>${avatar('')}<span class="who"><b>Workflow</b><span>recebe o briefing${p.modelos ? ' e as configurações' : ''}</span></span><span class="preview">${esc(String(p.briefing || '').slice(0, 120))}…</span><span class="chev"></span></summary>
      <div class="io one"><section><h4>Briefing</h4><pre>${esc(p.briefing)}</pre>${p.modelos ? `<h4>Configurações desta execução</h4><pre>${esc(JSON.stringify({ provedor: p.provedor, modelos: p.modelos, max_rodadas: p.max_rodadas }, null, 2))}</pre>` : ''}</section></div></details>`;
  }
  if (p.tipo === 'codigo') {
    const desc = p.fase === 'check' ? `confere o relatório · ${p.veredito || ''}` : 'conferência em código';
    return `<details class="step code" data-k="${esc(key)}" ${open}><summary>${avatar('')}<span class="who"><b>Workflow</b><span>${esc(desc)} · ${esc(p.titulo)}</span></span><span class="preview">${esc(firstLine(p.texto))}</span><span class="chev"></span></summary>
      <div class="io one"><section><div class="md">${md(p.texto)}</div></section></div></details>`;
  }
  if (p.tipo === 'fim') {
    return `<div class="step end">${verdictPill(p.veredito)} <span>Fim · ${minutes(p.duracao_s)} · ${p.rodadas} rodada(s) de correção</span></div>`;
  }
  const a = AGENTS[p.agente] || {};
  const mem = p.memoria || [];
  const preview = p.erro ? 'Erro: ' + p.erro : firstLine(p.saida);
  const kws = (String(p.saida || '').match(/^\s*[-*•]?\s*\**(OBJECT|AGREE|ACCEPT|DEFEND)\b[^\n]{0,40}/gim) || []).slice(0, 4)
    .map((l) => { const k = l.match(/OBJECT|AGREE|ACCEPT|DEFEND/i)[0].toUpperCase(); const alvo = (l.match(/\b(CLARA|TITO|BETO|VERA|TESSA|DUDA|ATLAS)\b/) || [])[1]; return `<span class="kw ${k}">${k}${alvo ? ' → ' + alvo : ''}</span>`; }).join('');
  return `<details class="step" data-k="${esc(key)}" data-agent="${p.agente}" style="--ac:${a.color}" ${open}>
    <summary>${avatar(p.agente)}<span class="who"><b>${p.agente}</b><span>${STEP_NAME[p.fase] || ''}${p.dimensao ? ' · ' + esc(p.dimensao) : ''}${p.rodada ? ' · correção ' + p.rodada : ''}</span></span>
      <span class="preview">${kws || esc(preview)}</span>
      <span class="facts"><code>${esc(short(p.modelo))}</code><span>${secs(p.ms)}</span><span title="tokens de entrada → saída">${kfmt(p.tokens?.entrada)}→${kfmt(p.tokens?.saida)}</span>${p.tentativas > 1 ? `<span class="mem" title="${esc('A API não respondeu (' + (p.erro_api || 'ocupada') + ') e o workflow tentou de novo')}">${p.tentativas} tentativas</span>` : ''}${mem.length ? `<span class="mem" title="Mensagens que vieram da memória própria do agente">memória ${mem.length}</span>` : ''}</span>
      <span class="chev"></span></summary>
    <div class="io">
      <section class="in"><h4>Entrada</h4>
        ${f.sistemas[p.agente] ? `<details class="sys" ${prefs.showSystem ? 'open' : ''}><summary>Instruções do sistema (${kfmt(f.sistemas[p.agente].length)} caracteres)</summary><pre>${esc(f.sistemas[p.agente])}</pre></details>` : ''}
        ${mem.length ? `<div class="memory"><h5>Da memória ${DA(p.agente)} ${p.agente} (${mem.length} mensagens anteriores, sem reenviar)</h5>${mem.map((m) => `<details class="mm ${m.role === 'AI' ? 'ai' : ''}"><summary>${m.role === 'AI' ? p.agente + ' respondeu' : 'recebeu'} · ${esc(firstLine(m.text, 70))}</summary><pre>${esc(m.text)}</pre></details>`).join('')}</div>` : '<p class="nomem">Sem memória nesta etapa: é a primeira fala do agente.</p>'}
        <h5>Mensagem desta etapa</h5><pre class="msgin">${esc(p.mensagem)}</pre>
      </section>
      <section class="out"><h4>Saída</h4>${p.erro ? `<p class="errline">${esc(p.erro)}</p>` : ''}${p.pensamento ? `<details class="mm thought"><summary>Raciocínio ${DA(p.agente)} ${esc(p.agente)} antes de responder · o workflow não lê esta parte</summary><pre>${esc(p.pensamento)}</pre></details>` : ''}<div class="md">${md(p.saida)}</div>
        <p class="tech">nó <code>${esc(p.no)}</code> · temperatura ${p.temperatura ?? '?'} · ${esc(p.provedor || '')}</p></section>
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
function tickLive() { }

function wireFlow(el, f) {
  el.querySelectorAll('.achip').forEach((b) => b.addEventListener('click', () => { flowState.filter = b.dataset.f; refreshFlow(current, true); }));
  el.querySelectorAll('details.step').forEach((d) => d.addEventListener('toggle', () => { if (d.open) flowState.open.add(d.dataset.k); else flowState.open.delete(d.dataset.k); }));
}

function wireResult(a) {
  view.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
    flowState.tab = t.dataset.tab;
    view.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === t));
    view.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== t.dataset.tab; });
  }));
  view.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { view.querySelector(`[data-i="${b.dataset.open}"]`).classList.remove('clamp'); b.remove(); }));
  $('#copy')?.addEventListener('click', async (ev) => {
    try { await navigator.clipboard.writeText(a.result.output); ev.target.textContent = 'Copiado ✓'; } catch { ev.target.textContent = 'Não foi possível copiar'; }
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
  try { history.replaceState(null, '', '#compare'); } catch { }
  view.innerHTML = '<div class="wrap wide"><p class="note">Lendo as execuções no banco do n8n…</p></div>';
  let rows = [];
  try { rows = await api('/api/compare'); } catch (e) { view.innerHTML = `<div class="wrap"><div class="card err"><h3>Não deu para comparar</h3><p>${esc(e.message)}</p></div></div>`; return; }
  const max = Math.max(...rows.map((r) => r.segundos || 0), 1);
  const papel = (r, k) => r.papeis[k] ? `<code>${esc(short(r.papeis[k].modelo))}</code><small>${r.papeis[k].chamadas}× · ${minutes(r.papeis[k].s)}</small>` : '-';
  view.innerHTML = `<div class="wrap wide"><div class="title"><h2>Comparar execuções</h2><span class="meta">Tudo lido do banco do n8n: só execuções que terminaram com sucesso.</span></div>
    <div class="card"><div class="tablewrap"><table class="cmp"><thead><tr>
      <th>Execução</th><th>Motor</th><th>ATLAS</th><th>Especialistas</th><th>MAX</th><th>Duração</th><th>Chamadas</th><th>Tokens (entrada → saída)</th><th>Conversa</th><th>Código barrou</th><th>Veredito</th></tr></thead><tbody>
      ${rows.map((r) => `<tr>
        <td><button class="linkbtn" data-open="${esc(r.abrir || 'exec-' + r.execucao)}">#${r.execucao}</button><small>${when(r.inicio)}</small></td>
        <td>${engineTag(r.engine)}</td><td>${papel(r, 'ATLAS')}</td><td>${papel(r, 'specialists')}</td><td>${papel(r, 'MAX')}</td>
        <td><span class="dur"><i style="--w:${Math.round(((r.segundos || 0) / max) * 100)}%"></i>${minutes(r.segundos)}</span></td>
        <td>${r.chamadas}</td><td>${kfmt(r.tokens_entrada)} → ${kfmt(r.tokens_saida)}</td>
        <td class="conv"><small>${r.falas_no_canal} falas no canal · ${r.replicas} réplica(s) · ${r.aceitas} aceita(s) · ${r.conflitos} conflito(s)${r.arbitragem ? ' · ATLAS arbitrou' : ''}</small></td>
        <td>${r.descartes_codigo}</td><td>${verdictPill(r.veredito)}<small>${r.correcoes ?? 0} correção</small></td></tr>`).join('')}
    </tbody></table></div>
    <p class="note">"Código barrou": falas e achados descartados pelas conferências em código (cópia, objeção sem motivo, objeção repetida, lei inventada). Clique numa execução para ver a entrada e a saída de cada agente.</p></div></div>`;
  view.querySelectorAll('.linkbtn[data-open]').forEach((b) => b.addEventListener('click', () => openAudit(b.dataset.open)));
}

async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}
let historyCache = [];
async function loadHistory() {
  let list = [];
  try { list = await api('/api/audits'); } catch { }
  historyCache = list;
  const h = $('#history');
  h.innerHTML = list.length ? list.map((a) => `<button class="hitem" data-id="${esc(a.id)}">
      <span class="t">${a.engine === 'gemini' ? '<i class="gdot" title="Gemini"></i>' : a.engine === 'groq' ? '<i class="gdot grq" title="Groq"></i>' : ''}${esc(a.title || 'Auditoria')}</span>
      <span class="m">${when(a.startedAt)}${a.models ? ' · ' + esc(a.models) : ''}${a.status === 'running' ? ' · <b class="runtxt">em andamento</b>' : a.status === 'error' ? ' · erro' : a.verdict ? ' · ' + (a.verdict === 'APPROVED' ? 'aprovado' : 'revisar') : ''}${a.seconds ? ' · ' + minutes(a.seconds) : ''}</span>
    </button>`).join('') : '<p class="hempty">Nenhuma auditoria ainda.</p>';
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
  try { a = await api(`/api/audits/${encodeURIComponent(id)}`); } catch (e) { view.innerHTML = `<div class="wrap"><div class="card err"><h3>Não encontrei esta auditoria</h3><p>${esc(e.message)}</p></div></div>`; return; }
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
    document.querySelectorAll('#status .dot').forEach((d) => { d.className = 'dot ' + (h[d.dataset.k] ? 'on' : 'off'); });
    return h;
  } catch {
    document.querySelectorAll('#status .dot').forEach((d) => { d.className = 'dot off'; });
    return null;
  }
}

const dlg = $('#settings');
const form = $('#settingsForm');
let draft = null;
async function loadConfig() {
  try { config = await api('/api/config'); } catch { config = null; }
  try { modelsAvail = await api('/api/models'); } catch { }
  updateRunCfg();
}
function updateRunCfg() {
  if (!config) { $('#runcfg').textContent = '⚙ Configurações'; $('#hint').textContent = ''; return; }
  const m = config.modelos[config.engine];
  $('#runcfg').innerHTML = `⚙ ${MOTOR[config.engine] || 'Local'} · ATLAS/MAX <code>${esc(short(m.atlas))}</code> · especialistas <code>${esc(short(m.especialistas))}</code> · ${config.max_rodadas} correção`;
  $('#hint').textContent = DICA[config.engine] || DICA.local;
}
function fillModels(engine) {
  const m = draft.modelos[engine];
  const list = modelsAvail[engine] || modelsAvail.local;
  $('#modelList').innerHTML = (list || []).map((x) => `<option value="${esc(x)}">`).join('');
  $('#modelsFor').textContent = ONDE[engine] || ONDE.local;
  for (const k of ['atlas', 'max', 'especialistas']) form.elements[k].value = m[k] || '';
  $('#perAgent').innerHTML = SPECIALISTS.map((p) => `<label>${avatar(p)} ${p}<input name="ag_${p}" list="modelList" autocomplete="off" placeholder="${esc(short(m.especialistas))}" value="${esc(m[p] || '')}"></label>`).join('');
}
function readModels(engine) {
  const m = { atlas: form.elements.atlas.value.trim(), max: form.elements.max.value.trim(), especialistas: form.elements.especialistas.value.trim() };
  for (const p of SPECIALISTS) { const v = form.elements['ag_' + p]?.value.trim(); if (v) m[p] = v; }
  draft.modelos[engine] = m;
}
async function openSettings() {
  await loadConfig();
  if (!config) { alert('O servidor do front-end não respondeu.'); return; }
  draft = JSON.parse(JSON.stringify(config));
  form.elements.engine.value = draft.engine;
  fillModels(draft.engine);
  form.elements.max_rodadas.value = String(draft.max_rodadas);
  form.elements.showSystem.checked = !!prefs.showSystem;
  form.elements.notify.checked = !!prefs.notify;
  form.elements.interval.value = String(prefs.interval);
  form.elements.theme.value = prefs.theme;
  form.elements.compact.checked = !!prefs.compact;
  const h = await health();
  $('#conn').innerHTML = h ? [
    ['n8n', h.n8n, h.n8nUrl], ['LM Studio', h.lmstudio, h.lmstudioUrl], ['Banco do n8n (entrada e saída de cada agente)', h.db, h.dbPath],
  ].map(([n, ok, d]) => `<li><span class="dot ${ok ? 'on' : 'off'}"></span><b>${n}</b><code>${esc(d)}</code></li>`).join('') : '<li>Servidor fora do ar</li>';
  dlg.showModal();
}
form.addEventListener('change', (e) => {
  if (e.target.name === 'engine') { readModels(draft.engine); draft.engine = e.target.value; fillModels(draft.engine); }
  if (e.target.name === 'theme') { prefs.theme = e.target.value; applyPrefs(); }
  if (e.target.name === 'compact') { prefs.compact = e.target.checked; applyPrefs(); }
});
$('#saveSettings').addEventListener('click', async (e) => {
  e.preventDefault();
  readModels(draft.engine);
  draft.max_rodadas = Number(form.elements.max_rodadas.value);
  prefs.showSystem = form.elements.showSystem.checked;
  prefs.interval = Number(form.elements.interval.value);
  prefs.notify = form.elements.notify.checked;
  if (prefs.notify && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { } }
  savePrefs();
  try { config = { ...config, ...(await api('/api/config', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ engine: draft.engine, max_rodadas: draft.max_rodadas, modelos: draft.modelos }) })) }; } catch (err) { alert('Não salvou: ' + err.message); return; }
  updateRunCfg();
  dlg.close();
  if (current && current !== 'compare') { flowState.sig = ''; const id = current; current = null; openAudit(id); }
});
dlg.addEventListener('close', () => { applyPrefs(); });

const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, window.innerHeight * 0.4) + 'px'; $('#send').disabled = input.value.trim().length < 40; };
input.addEventListener('input', grow);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#composer').requestSubmit(); });
$('#sample').addEventListener('click', async () => { const { briefing } = await api('/api/sample'); input.value = briefing; grow(); input.focus(); });
$('#runcfg').addEventListener('click', openSettings);
$('#openSettings').addEventListener('click', openSettings);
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
    view.innerHTML = `<div class="wrap"><div class="card err"><h3>Não deu para começar</h3><p>${esc(err.message)}</p></div></div>`;
  }
});
$('#newAudit').addEventListener('click', () => { try { history.replaceState(null, '', location.pathname); } catch { } renderHello(); input.focus(); $('#side').classList.remove('open'); });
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
