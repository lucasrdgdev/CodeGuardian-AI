import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROVEDOR = process.env.CG_PROVEDOR || 'lmstudio';
const PROVEDORES = {
  lmstudio: { modelo: 'qwen/qwen3-4b-2507', especialistas: 'qwen/qwen3.5-2b', cred: { id: 'cgLmStudio000001', name: 'LM Studio (CodeGuardian)' }, fatorTokens: 1 },
  gemini: { modelo: 'gemini-3-flash-preview', cred: { id: 'cgGemini00000001', name: 'Gemini (CodeGuardian)' }, fatorTokens: 6 },
  groq: { modelo: 'openai/gpt-oss-120b', cred: { id: 'cgGroq0000000001', name: 'Groq (CodeGuardian)' }, fatorTokens: 2 },
};
if (!PROVEDORES[PROVEDOR]) throw new Error('CG_PROVEDOR deve ser lmstudio, gemini ou groq');
const P = PROVEDORES[PROVEDOR];
const MODEL = process.env.CG_MODEL_CONSOLIDACAO || process.env.CG_MODEL || P.modelo;
const MODEL_ESP = process.env.CG_MODEL_ESPECIALISTAS || process.env.CG_MODEL || P.especialistas || P.modelo;
const MODELOS_TXT = MODEL === MODEL_ESP ? MODEL : `${MODEL_ESP} (specialists) + ${MODEL} (Orchestrator and Report)`;
const CRED = { id: process.env.CG_CRED_ID || P.cred.id, name: P.cred.name };

const PERFIL = process.env.CG_PERFIL || 'completo';
const RAPIDO = PERFIL === 'rapido';
const MAX_RODADAS = Number(process.env.CG_MAX_RODADAS ?? (RAPIDO ? 0 : 1));
const MODO_RAPIDO = `

# FAST MODE (takes priority over the limits above)
- At most 3 items per section, each in 1 line.
- "Summary for the team": 1 sentence.
- Report: matrix with at most 4 risks and 1 action per plan phase.
- Do not explain your reasoning. Go straight to the requested format.`;
const tokens = (n, maxRapido = 500) => Math.round((RAPIDO ? Math.min(n, maxRapido) : n) * P.fatorTokens);

const firstCodeBlock = (file) => {
  const md = readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
  const m = md.match(/```[a-z]*\n([\s\S]*?)```/);
  if (!m) throw new Error(`Sem bloco de código em ${file}`);
  return m[1].trim();
};

const SYS = {
  orq: firstCodeBlock('agentes/01-orquestrador.md'),
  req: firstCodeBlock('agentes/02-requisitos.md'),
  arq: firstCodeBlock('agentes/03-arquitetura.md'),
  bp: firstCodeBlock('agentes/04-boas-praticas.md'),
  seg: firstCodeBlock('agentes/05-seguranca.md'),
  tst: firstCodeBlock('agentes/06-testes.md'),
  dev: firstCodeBlock('agentes/07-devops.md'),
  rel: firstCodeBlock('agentes/08-relatorio.md'),
};
const BRIEFING = firstCodeBlock('docs/briefing.md');

const trocar = (texto, pares, nome) => pares.reduce((t, [de, para]) => {
  const achou = de instanceof RegExp ? de.test(t) : t.includes(de);
  if (!achou) throw new Error(`v1: trecho não encontrado em ${nome}: ${de}`);
  return t.replace(de, para);
}, texto);
const SYS_V1 = {
  ...SYS,
  orq: trocar(SYS.orq, [
    ['You do not audit. You plan, arbitrate and review.', 'You do not audit. You plan and review.'],
    [/TASK: ARBITRATE\n[\s\S]*?(?=TASK: REVIEW\n)/, ''],
    ['  b) Were the arbitration DECISIONS respected?\n', ''],
    ['- Item a (scores versus HIGH risks) is checked automatically by the workflow. Do not write it.',
      '- Items a (scores versus HIGH risks) and b (each of the 6 dimensions has a score) are checked automatically by the workflow. Do not write them.'],
    ['You MUST answer the 3 items', 'You MUST answer the 2 items'],
    ['b) fail: <which decision was contradicted>\nc) ok: no invented fact\nd) ok: <reason>',
      'c) fail: "<the invented passage>"\nd) ok: <reason>'],
    ['If items b–d are ok', 'If items c and d are ok'],
    ['After the 3 items', 'After the 2 items'],
    ['citing the item (b, c or d)', 'citing the item (c or d)'],
    ['  c) Is there any fact that is not in the briefing, the reviews or the decisions?', '  c) Is there any fact that is not in the briefing or the reviews?'],
    ['a finding that appears in #REVIEWS or #DECISIONS is NOT invented', 'a finding that appears in #REVIEWS is NOT invented'],
    ['appears in none of #BRIEFING, #REVIEWS or #DECISIONS', 'appears in neither #BRIEFING nor #REVIEWS'],
    ['Delimited blocks: #BRIEFING, #PLAN, #SUMMARIES, #POINTS_OF_ATTENTION, #REVIEWS, #DECISIONS, #REPORT (depending on the task).',
      'Delimited blocks: #BRIEFING, #REVIEWS, #REPORT (depending on the task).'],
  ], 'orquestrador'),
  rel: trocar(SYS.rel, [
    ["You receive the main findings of 6 specialists (up to 3 per dimension, most severe first), the information gaps and the Orchestrator's decisions.",
      'You receive the main findings of 6 specialists (up to 3 per dimension, most severe first) and the information gaps.'],
    ['4. The #DECISIONS are mandatory: no recommendation may contradict a DECISION. If a specialist recommended something the DECISION discarded, use the DECISION instead.',
      '4. There is no arbitration step in this version: base every recommendation on the #REVIEWS.'],
    ['Delimited blocks: #BRIEFING, #REVIEWS, #DECISIONS and, optionally, #FEEDBACK.', 'Delimited blocks: #BRIEFING, #REVIEWS and, optionally, #FEEDBACK.'],
  ], 'relatorio'),
};

function secao(texto, nome) {
  const linhas = String(texto).split('\n');
  const ehTitulo = (l) => /^\s*(#{1,6}\s+|\*\*[^*]+\*\*:?\s*$)/.test(l);
  const i = linhas.findIndex((l) => ehTitulo(l) && l.toLowerCase().includes(nome.toLowerCase()));
  if (i < 0) return '';
  const fim = linhas.findIndex((l, k) => k > i && ehTitulo(l));
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n').trim();
}
function resumoDe(texto) {
  return secao(texto, 'Summary for the team') || String(texto).slice(-400).trim();
}
function itens(texto, max, lim, prioriza) {
  const todas = String(texto).split('\n').map((l) => l.trim());
  let ls = todas.filter((l) => /^([-*•]|\d+[.)])\s+/.test(l));
  if (!ls.length) ls = todas.filter((l) => l.length > 20);
  if (prioriza) {
    const nivel = (l) => (/\bHIGH\b/.test(l) ? 0 : /\bMEDIUM\b/.test(l) ? 1 : /\bLOW\b/.test(l) ? 3 : 2);
    ls = ls.map((l, i) => [l, i]).sort((a, b) => nivel(a[0]) - nivel(b[0]) || a[1] - b[1]).map((p) => p[0]);
  }
  return ls.slice(0, max).map((l) => {
    const c = l.replace(/\*\*/g, '');
    return c.length > lim ? c.slice(0, c.lastIndexOf(' ', lim)) + '…' : c;
  }).join('\n');
}
const FUNCOES = '\n' + [secao, resumoDe, itens].map((f) => f.toString()).join('\n');

function lerTabelas(relatorio) {
  const celulas = (l) => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.replace(/\*\*/g, '').trim());
  const linhas = String(relatorio).split('\n').map((l) => l.trim()).filter((l) => l.startsWith('|')).map(celulas);
  const notas = {};
  const altas = [];
  for (const c of linhas) {
    if (c.length < 3 || /^:?-{2,}:?$/.test(c[0])) continue;
    if (/^(HIGH|MEDIUM|LOW)$/i.test(c[0])) {
      if (/^HIGH$/i.test(c[0])) altas.push({ risco: c[1], dim: c[2].toLowerCase() });
      continue;
    }
    const n = c[1].match(/^(\d+(?:[.,]\d+)?)/);
    if (n) notas[c[0].toLowerCase()] = parseFloat(n[1].replace(',', '.'));
  }
  return { notas, altas };
}
function checarNotas(relatorio) {
  const { notas, altas } = lerTabelas(relatorio);
  const dims = Object.keys(notas);
  if (!dims.length) return { ok: false, linha: 'a) fail (automatic check): the "Scores by dimension" table is missing or has no numeric scores.' };
  const problemas = [];
  for (const d of dims) if (notas[d] < 0 || notas[d] > 10) problemas.push(`${d} has score ${notas[d]}, outside 0–10`);
  for (const r of altas) {
    for (const d of dims.filter((k) => r.dim.includes(k) || k.includes(r.dim))) {
      if (notas[d] > 5) problemas.push(`${d} has a HIGH risk ("${r.risco.slice(0, 60)}") but score ${notas[d]}; lower it to 5 or less`);
    }
  }
  return problemas.length
    ? { ok: false, linha: 'a) fail (automatic check): ' + problemas.join('; ') + '.' }
    : { ok: true, linha: `a) ok (automatic check): ${altas.length} HIGH risk(s), all in dimensions scored 5 or less.` };
}
function checarDimensoes(relatorio, permitidas) {
  const { notas } = lerTabelas(relatorio);
  const dims = Object.keys(notas);
  const casa = (d, p) => d.includes(p) || p.includes(d);
  const extras = dims.filter((d) => !permitidas.some((p) => casa(d, p)));
  const faltam = permitidas.filter((p) => !dims.some((d) => casa(d, p)));
  const problemas = [];
  if (extras.length) problemas.push(`${extras.join(', ')} scored with no review behind it; write "not assessed" instead`);
  if (faltam.length) problemas.push(`${faltam.join(', ')} has no numeric score`);
  return problemas.length
    ? { ok: false, linha: 'b) fail (automatic check): ' + problemas.join('; ') + '.' }
    : { ok: true, linha: `b) ok (automatic check): all ${permitidas.length} reviewed dimensions have a score, and no other.` };
}
function checarCitacao(linha, relatorio, fontes) {
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const palavras = (t) => norm(t).split(' ').filter((w) => w.length > 1 || /\d/.test(w));
  const citas = [...String(linha).matchAll(/["“]([^"“”]{3,}?)["”]/g)].map((c) => c[1]).filter((c) => palavras(c).length);
  if (!citas.length) return null;
  const nf = norm(fontes);
  const vocab = new Set(nf.split(' '));
  const temPalavra = (w) => vocab.has(w) || vocab.has(w.replace(/s$/, '')) || vocab.has(w + 's');
  let secao = '';
  const linhasRel = String(relatorio).split('\n').map((l) => {
    if (/^\s*#/.test(l)) secao = l;
    return { n: norm(l), pergunta: /\?[\s*_]*$/.test(l) || /question/i.test(secao) };
  });
  const motivos = [];
  for (const c of citas) {
    const nc = norm(c);
    const onde = linhasRel.filter((l) => nc && l.n.includes(nc));
    if (onde.length && onde.every((l) => l.pergunta)) { motivos.push(`"${c}" is a question for the client, not a fact`); continue; }
    if (nf.includes(nc)) { motivos.push(`"${c}" is in #BRIEFING or #REVIEWS`); continue; }
    if (palavras(c).every(temPalavra)) { motivos.push(`every word of "${c}" comes from #BRIEFING or #REVIEWS`); continue; }
    return null;
  }
  return 'c) ok (automatic check overruled the reviewer): ' + motivos.join('; ') + '.';
}
function revisarItemC(texto, relatorio, fontes) {
  const linhas = String(texto).split('\n');
  const i = linhas.findIndex((l) => /^\s*[*_]*c\)[*_]*\s*:?\s*[*_]*fail/i.test(l));
  if (i < 0) return texto;
  const nova = checarCitacao(linhas[i], relatorio, fontes);
  if (!nova) return texto;
  linhas[i] = nova;
  return linhas.filter((l, j) => j === i || !/^\s*[-*•]\s*[*_]*c\)/i.test(l)).join('\n');
}
const CHECAGEM = '\n' + [lerTabelas, checarNotas, checarDimensoes, checarCitacao, revisarItemC].map((f) => f.toString()).join('\n');

function semArtigos(texto, briefing) {
  return String(texto).replace(/\s*\(?\b(?:Art\.?|Article)\s*(\d+)\)?/gi,
    (m, n) => (new RegExp('\\b(?:Art\\.?|Article)\\s*' + n + '\\b', 'i').test(briefing) ? m : ''));
}
function parecido(a, b) {
  const ws = (t) => new Set(String(t).toLowerCase().replace(/\[(high|medium|low)\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 3));
  const A = ws(a), B = ws(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}
function objecaoValida(linha, briefing) {
  const nb = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const b = ' ' + nb(briefing) + ' ';
  const citas = [...String(linha).matchAll(/["“]([^"“”]+)["”]/g)].map((c) => nb(c[1])).filter((c) => c.split(' ').length >= 3);
  if (citas.some((c) => b.includes(' ' + c + ' '))) return true;
  const restricao = /\b(budget|deadline|months?|devs?|developers?|team size|already (decided|chosen|made)|decisions?|decided)\b/i.test(linha);
  const caro = /\b(cloud|auto-?scaling|multi-?cloud|microservices?|kubernetes|k8s|aws|azure|gcp|cluster|load balanc\w*|failover|redundan\w*)\b/i.test(linha);
  return restricao && caro;
}
function prepararDebate(s, nomes) {
  const limpo = (t) => semArtigos(t, s.briefing);
  const blocos = {};
  for (const b of String(s.pareceres).split(/\n(?=## )/)) {
    const m = b.trim().match(/^## (.+)\n([\s\S]*)$/);
    if (!m) continue;
    const [achados, gaps] = m[2].split(/\nGaps:\n/);
    blocos[m[1].trim()] = { achados: limpo(achados).trim(), gaps: limpo(gaps || '').trim() };
  }
  const areas = Object.keys(nomes).filter((r) => blocos[r]);
  const debate = {};
  for (const r of Object.keys(nomes)) {
    debate[r] = {
      mine: blocos[r] ? blocos[r].achados : 'No findings.',
      others: areas.filter((o) => o !== r).map((o) => `## ${nomes[o]} (${o})\n${blocos[o].achados}`).join('\n'),
    };
  }
  const artigos = (String(s.pareceres) + s.resumos).length - (limpo(s.pareceres) + limpo(s.resumos)).length > 0;
  return { ...s, debate, blocos, resumos: limpo(s.resumos), objecoes: '', finais: {}, descartes: [],
    artigos_removidos: artigos ? 'Removed law article numbers that are not in the briefing from the reviews.' : '' };
}
function salvarDebate(s, texto, rotulo, persona) {
  const t = semArtigos(texto, s.briefing);
  const objs = t.split('\n').map((l) => l.trim()).filter((l) => /^([-*•]\s*)?[*_]*OBJECT\b/i.test(l));
  const boas = objs.filter((l) => objecaoValida(l, s.briefing));
  const descartes = [...s.descartes];
  if (objs.length > boas.length) descartes.push(`${persona}: ${objs.length - boas.length} objection(s) with no quote from the briefing and no constraint`);
  const fin = secao(t, 'Final findings');
  const meus = String(s.debate[rotulo].mine).split('\n').filter((l) => l.trim());
  const outros = String(s.debate[rotulo].others).split('\n').filter((l) => /\[(HIGH|MEDIUM|LOW)\]/.test(l));
  const linhas = (fin ? itens(fin, 3, 220, true) : '').split('\n').filter((l) => /\[(HIGH|MEDIUM|LOW)\]/.test(l));
  const proprias = linhas.filter((l) => {
    const own = Math.max(0, ...meus.map((m) => parecido(l, m)));
    const other = Math.max(0, ...outros.map((o) => parecido(l, o)));
    return !(own < 0.35 && other >= 0.6);
  });
  if (linhas.length > proprias.length) descartes.push(`${persona}: ${linhas.length - proprias.length} final finding(s) copied from another agent`);
  return { ...s, descartes,
    objecoes: s.objecoes + (boas.length ? `\n[${persona}]\n` + boas.join('\n') : ''),
    finais: { ...s.finais, [rotulo]: proprias.length ? proprias.join('\n') : null },
    roteiro: [...s.roteiro, { etapa: `Discussion · ${rotulo} (${persona})`, texto: String(texto) }] };
}
function aplicarDebate(s, nomes) {
  const areas = Object.keys(nomes).filter((r) => s.blocos[r]);
  const pareceres = '\n\n' + areas.map((r) => `## ${r}\n` + (s.finais[r] || s.blocos[r].achados) + (s.blocos[r].gaps ? '\nGaps:\n' + s.blocos[r].gaps : '')).join('\n\n');
  const pontos = s.objecoes ? 'Objections raised in the discussion round:' + s.objecoes : 'No objections.';
  const resumo = areas.map((r) => `- ${nomes[r]}: ${s.finais[r] ? 'rewrote its findings' : 'kept its original findings'}`).join('\n');
  const filtros = [s.artigos_removidos, ...s.descartes.map((d) => 'Dropped by the code check: ' + d)].filter(Boolean).join('\n');
  return { ...s, pareceres, pontos,
    roteiro: [...s.roteiro, { etapa: 'Discussion · result', texto: (s.objecoes ? 'Objections kept:' + s.objecoes : 'No objections kept.') + '\n\n' + resumo + (filtros ? '\n\n' + filtros : '') }] };
}
function checarArtigos(relatorio, briefing) {
  const achados = [...new Set([...String(relatorio).matchAll(/\b(?:Art\.?|Article)\s*\d+/gi)].map((m) => m[0]))]
    .filter((a) => semArtigos(a, briefing) === '');
  return achados.length
    ? { ok: false, linha: `e) fail (automatic check): the report cites ${achados.join(', ')}, which is not in the briefing; remove the article number.` }
    : { ok: true, linha: 'e) ok (automatic check): no law article number outside the briefing.' };
}
const DEBATE = '\n' + [semArtigos, parecido, objecaoValida, prepararDebate, salvarDebate, aplicarDebate].map((f) => f.toString()).join('\n');

function gerar(versao) {
  const v2 = versao >= 2;
  const v3 = versao === 3;
  const S = v2 ? SYS : SYS_V1;
  let x = 0;
  const nodes = [];
  const connections = {};

  const Y = 0, Y_SUB = 220, Y_LOOP = -260;
  let cx = 0;
  const avancar = (largura) => { const p = [cx, Y]; cx += largura; return p; };
  const etapas = [];
  let etapaAtual = null;
  const abrirEtapa = (titulo, texto, cor) => { etapaAtual = { titulo, texto, cor, x0: cx }; };
  const fecharEtapa = () => { etapaAtual.x1 = cx; etapas.push(etapaAtual); cx += 80; };

  const link = (from, to, type = 'main', outIndex = 0) => {
    connections[from] ??= {};
    connections[from][type] ??= [];
    while (connections[from][type].length <= outIndex) connections[from][type].push([]);
    connections[from][type][outIndex].push({ node: to, type, index: 0 });
  };
  const code = (name, js, p = avancar(220)) => nodes.push({
    id: `n${++x}`, name, type: 'n8n-nodes-base.code', typeVersion: 2, position: p,
    parameters: { mode: 'runOnceForAllItems', jsCode: js },
  });
  const llm = (name, temperature, p, maxTokens = 1300, maxRapido = 500, modelId = MODEL) => nodes.push({
    id: `n${++x}`, name, type: '@n8n/n8n-nodes-langchain.lmChatOpenAi', typeVersion: 1.2, position: p,
    parameters: {
      model: { __rl: true, mode: 'id', value: modelId },
      options: { temperature, maxTokens: tokens(maxTokens, maxRapido), timeout: 900000, maxRetries: 1 },
    },
    credentials: { openAiApi: CRED },
  });
  const agent = (name, systemMessage, text, modelo) => {
    const p = avancar(300);
    nodes.push({
      id: `n${++x}`, name, type: '@n8n/n8n-nodes-langchain.agent', typeVersion: 3.1, position: p,
      parameters: { promptType: 'define', text, options: { systemMessage: systemMessage + (RAPIDO ? MODO_RAPIDO : ''), maxIterations: 3 } },
    });
    llm(modelo.nome, modelo.temp, [p[0], Y_SUB], modelo.maxTokens, modelo.maxRapido, modelo.id);
    link(modelo.nome, name, 'ai_languageModel');
    return p;
  };

  abrirEtapa('Input', 'Paste the briefing in the **Chat** or use **Manual test** (uses the default briefing).', 7);
  const pChat = avancar(0);
  nodes.push({ id: `n${++x}`, name: 'Chat', type: '@n8n/n8n-nodes-langchain.chatTrigger', typeVersion: 1.1,
    position: pChat, webhookId: `codeguardian-chat-v${versao}`, parameters: { options: { responseMode: 'lastNode' } } });
  nodes.push({ id: `n${++x}`, name: 'Manual test', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1,
    position: [pChat[0], Y_SUB], parameters: {} });
  cx += 240;

  code('Initial state', `
const BRIEFING_PADRAO = ${JSON.stringify(BRIEFING)};
const entrada = $input.first().json.chatInput;
return [{ json: {
  briefing: (entrada && entrada.trim().length > 40) ? entrada.trim() : BRIEFING_PADRAO,
  rodada: 0,
  max_rodadas: ${MAX_RODADAS},
  resumos: '',
  pontos: '',
  pareceres: '',
  decisoes: '',
  feedback: '',
  inicio: new Date().toISOString(),
  roteiro: [],
}}];`);
  link('Chat', 'Initial state'); link('Manual test', 'Initial state');
  fecharEtapa();

  abrirEtapa('1 · Plan', 'The **Orchestrator (ATLAS)** reads the briefing and writes the plan with questions for each specialist.', 4);
  const pPlan = agent('1 · Orchestrator · Plan', S.orq,
    `=TASK: PLAN\n#BRIEFING\n{{ $json.briefing }}\n#BRIEFING`,
    { nome: 'LLM · ATLAS plan', temp: 0.2 });
  link('Initial state', '1 · Orchestrator · Plan');

  code('Save plan', `
const s = $('Initial state').first().json;
const plano = $input.first().json.output;
return [{ json: { ...s, plano, roteiro: [...s.roteiro, { etapa: 'Orchestrator · PLAN', texto: plano }] } }];`);
  link('1 · Orchestrator · Plan', 'Save plan');
  fecharEtapa();

  const PROMPT_ESPECIALISTA = `=#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#PLAN\n{{ $json.plano }}\n#PLAN\n#PREVIOUS_SUMMARIES\n{{ $json.resumos || 'You are the first specialist.' }}\n#PREVIOUS_SUMMARIES`;
  const PROMPT_INDEPENDENTE = `=#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#PLAN\n{{ $json.plano }}\n#PLAN\n#PREVIOUS_SUMMARIES\nNot used in this step: analyze only your own dimension, without looking at the others.\n#PREVIOUS_SUMMARIES`;
  const LEEM_RESUMOS = ['TESSA', 'DUDA'];

  const todos = [
    ['2 · Requirements (CLARA)', S.req, 'Requirements', 'CLARA'],
    ['3 · Architecture (TITO)', S.arq, 'Architecture', 'TITO'],
    ['4 · Code Practices (BETO)', SYS.bp, 'Code Practices', 'BETO'],
    ['5 · Security (VERA)', SYS.seg, 'Security', 'VERA'],
    ['6 · Testing (TESSA)', SYS.tst, 'Testing', 'TESSA'],
    ['7 · DevOps (DUDA)', SYS.dev, 'DevOps', 'DUDA'],
  ];
  const especialistas = todos;

  abrirEtapa('2 · Specialists (one after another)',
    'Each one audits **one** dimension and returns a review. The **Save** node stores the review and passes the **summary** on.', 6);
  let anterior = 'Save plan';
  especialistas.forEach(([nome, sys, rotulo, persona]) => {
    const reg = `Save ${rotulo}`;
    agent(nome, sys, LEEM_RESUMOS.includes(persona) ? PROMPT_ESPECIALISTA : PROMPT_INDEPENDENTE,
      { nome: `LLM · ${persona}`, temp: 0.3, id: MODEL_ESP });
    link(anterior, nome);
    code(reg, `${FUNCOES}
const s = $('${anterior}').first().json;
const parecer = $input.first().json.output || '';
const achados = secao(parecer, 'Findings');
const lacunas = secao(parecer, 'gaps');
const pontos = secao(parecer, 'Points of attention');
const compacto = '## ${rotulo}\\n' + itens(achados || parecer, 3, 220, true) + (lacunas ? '\\nGaps:\\n' + itens(lacunas, 2, 160) : '');
return [{ json: { ...s,
  resumos: s.resumos + '\\n- ${rotulo}: ' + resumoDe(parecer),
  pontos: s.pontos + (pontos ? '\\n[${rotulo}]\\n' + pontos : ''),
  pareceres: s.pareceres + '\\n\\n' + compacto,
  roteiro: [...s.roteiro, { etapa: '${rotulo}', texto: parecer }] } }];`);
    link(nome, reg);
    anterior = reg;
  });
  fecharEtapa();

  if (v3) {
    const NOMES = Object.fromEntries(especialistas.map(([, , rotulo, persona]) => [rotulo, persona]));
    const TAREFA = readFileSync(join(ROOT, 'v3-discussion', 'discuss-task.txt'), 'utf8').replace(/\r\n/g, '\n').trim();
    abrirEtapa('3 · Discussion (one round)',
      'Each specialist reads the **main findings of the other 5** and answers **once**: OBJECT / AGREE, then its final findings. One fixed pass: the flow stops it, not the AI.', 5);
    code('Prepare discussion', `${FUNCOES}${DEBATE}
const s = $('${anterior}').first().json;
return [{ json: prepararDebate(s, ${JSON.stringify(NOMES)}) }];`);
    link(anterior, 'Prepare discussion');
    anterior = 'Prepare discussion';
    especialistas.forEach(([nome, sys, rotulo, persona]) => {
      const num = nome.split(' · ')[0];
      const no = `${num}b · ${rotulo} discusses (${persona})`;
      const reg = `Save discussion ${rotulo}`;
      agent(no, sys,
        `=TASK: DISCUSS\n#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#MY_FINDINGS\n{{ $json.debate[${JSON.stringify(rotulo)}].mine }}\n#MY_FINDINGS\n#OTHER_FINDINGS\n{{ $json.debate[${JSON.stringify(rotulo)}].others }}\n#OTHER_FINDINGS\n${TAREFA}`,
        { nome: `LLM · ${persona} discuss`, temp: 0.3, id: MODEL_ESP, maxTokens: 700, maxRapido: 400 });
      link(anterior, no);
      code(reg, `${FUNCOES}${DEBATE}
const s = $('${anterior}').first().json;
return [{ json: salvarDebate(s, $input.first().json.output || '', ${JSON.stringify(rotulo)}, ${JSON.stringify(persona)}) }];`);
      link(no, reg);
      anterior = reg;
    });
    code('Apply discussion', `${FUNCOES}${DEBATE}
const s = $input.first().json;
return [{ json: aplicarDebate(s, ${JSON.stringify(NOMES)}) }];`);
    link(anterior, 'Apply discussion');
    anterior = 'Apply discussion';
    fecharEtapa();
  }

  let pArb = null;
  if (v2) {
    abrirEtapa(`${v3 ? 4 : 3} · Arbitrate`, 'The **Orchestrator** compares the recommendations with budget, deadline and team, and decides the conflicts.', 4);
    const REGRAS_ARB = v3 ? '\n' + readFileSync(join(ROOT, 'v3-discussion', 'arbitrate-rules.txt'), 'utf8').replace(/\r\n/g, '\n').trim() : '';
    pArb = agent('1 · Orchestrator · Arbitrate', SYS.orq,
      `=TASK: ARBITRATE\n#PLAN\n{{ $json.plano }}\n#PLAN\n#SUMMARIES\n{{ $json.resumos }}\n#SUMMARIES\n#POINTS_OF_ATTENTION\n{{ $json.pontos }}\n#POINTS_OF_ATTENTION${REGRAS_ARB}`,
      { nome: 'LLM · ATLAS arbitrate', temp: 0.2 });
    link(anterior, '1 · Orchestrator · Arbitrate');
    code('Save decisions', `
const s = $('${anterior}').first().json;
const decisoes = String($input.first().json.output || '').split('\\n')
  .filter(l => !/^\\s*(VERDICT|TASK)\\s*:/i.test(l))
  .filter((l, _, all) => !(/^\\s*No conflicts\\.?\\s*$/i.test(l) && all.some(x => /^\\s*CONFLICT\\s*:/i.test(x))))
  .join('\\n').trim() || 'No conflicts';
return [{ json: { ...s, decisoes, roteiro: [...s.roteiro, { etapa: 'Orchestrator · ARBITRATE', texto: decisoes }] } }];`);
    link('1 · Orchestrator · Arbitrate', 'Save decisions');
    anterior = 'Save decisions';
    fecharEtapa();
  }

  abrirEtapa(`${v3 ? 5 : v2 ? 4 : 3} · Report and review (bounded loop)`,
    `**MAX** writes the report. The **Orchestrator** reviews it. If it asks for fixes, **New round** (above) goes back to the report, at most ${MAX_RODADAS}x. The **Stop?** node decides when to stop, not the AI.`, 3);
  const pPrep = avancar(220);
  code('Prepare report', `return [{ json: $input.first().json }];`, pPrep);
  link(anterior, 'Prepare report');

  const DECISOES = v2 ? `\n#DECISIONS\n{{ $json.decisoes || 'No conflicts' }}\n#DECISIONS` : '';
  agent('8 · Report (MAX)', S.rel,
    `=#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#REVIEWS\n{{ $json.pareceres }}\n#REVIEWS${DECISOES}{{ $json.feedback ? '\\n#FEEDBACK\\n' + $json.feedback + '\\n#FEEDBACK' : '' }}`,
    { nome: 'LLM · MAX', temp: 0.3, maxTokens: 1700, maxRapido: 800 });
  link('Prepare report', '8 · Report (MAX)');

  code('Save report', `
const s = $('Prepare report').first().json;
const relatorio = $input.first().json.output;
return [{ json: { ...s, relatorio,
  roteiro: [...s.roteiro, { etapa: 'Report · round ' + s.rodada, texto: relatorio }] } }];`);
  link('8 · Report (MAX)', 'Save report');

  agent('1 · Orchestrator · Review', S.orq,
    `=TASK: REVIEW\n#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#REVIEWS\n{{ $json.pareceres }}\n#REVIEWS${DECISOES}\n#REPORT\n{{ $json.relatorio }}\n#REPORT`,
    { nome: 'LLM · ATLAS review', temp: 0.1, maxTokens: 450, maxRapido: 300 });
  link('Save report', '1 · Orchestrator · Review');

  const DIMS = todos.map(([, , rotulo]) => rotulo.toLowerCase());
  const AUTO = v3 ? `[checarNotas(s.relatorio), checarArtigos(s.relatorio, s.briefing)]`
    : v2 ? `[checarNotas(s.relatorio)]` : `[checarNotas(s.relatorio), checarDimensoes(s.relatorio, ${JSON.stringify(DIMS)})]`;
  const [LETRAS_AUTO, LETRAS_LLM, N_LLM] = v2 ? ['a', 'B-D', 3] : ['ab', 'C-D', 2];
  const EXTRA_V3 = v3 ? '\n' + [semArtigos, checarArtigos].map((f) => f.toString()).join('\n') : '';
  code('Evaluate verdict', `${CHECAGEM}${EXTRA_V3}
const s = $('Save report').first().json;
const auto = ${AUTO};
const bruto = String($input.first().json.output || '').split('\\n').filter(l => !/^\\s*[*_]*[${LETRAS_AUTO}]\\)/i.test(l)).join('\\n').trim();
const doModelo = revisarItemC(bruto, s.relatorio, [s.briefing, s.pareceres, s.decisoes || ''].join('\\n'));
const limpo = doModelo.replace(/[*#_]/g, '').toUpperCase().replace(/OK\\s*\\|\\s*FAIL\\s*:?/g, '');
const m = limpo.match(/VERDICT\\s*:?\\s*(APPROVED|REVISE)/) || limpo.match(/\\b(APPROVED|REVISE)\\b/);
const respondidos = (limpo.match(/^\\s*[${LETRAS_LLM}]\\)\\s*:?\\s*(OK|FAIL)/gm) || []).length;
const falhas = (limpo.match(/^\\s*[${LETRAS_LLM}]\\)\\s*:?\\s*FAIL/gm) || []).length + auto.filter(x => !x.ok).length;
const veredito = falhas > 0 ? 'REVISE' : respondidos >= ${N_LLM} ? 'APPROVED' : (m && m[1] === 'APPROVED' ? 'APPROVED' : 'REVISE');
const revisao = auto.map(x => x.linha).join('\\n') + '\\n' + doModelo.replace(/^(.*VERDICT\\W*)(APPROVED|REVISE)\\b(.*)$/im,
  (t, a, v, b) => v === veredito ? t : a + veredito + b.trimEnd() + ' (decided by the workflow from the checklist; the model wrote ' + v + ')');
const parar = veredito === 'APPROVED' || s.rodada >= s.max_rodadas;
return [{ json: { ...s, veredito, parar, revisao,
  roteiro: [...s.roteiro, { etapa: 'Orchestrator · REVIEW (round ' + s.rodada + ') → ' + veredito, texto: revisao }] } }];`);
  link('1 · Orchestrator · Review', 'Evaluate verdict');

  const pIf = avancar(240);
  nodes.push({ id: `n${++x}`, name: 'Stop?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: pIf,
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 },
        conditions: [{ id: 'c1', leftValue: '={{ $json.parar }}', rightValue: true,
          operator: { type: 'boolean', operation: 'true', singleValue: true } }],
        combinator: 'and',
      },
      options: {},
    } });
  link('Evaluate verdict', 'Stop?');

  code('New round', `
const s = $input.first().json;
return [{ json: { ...s, rodada: s.rodada + 1, feedback: s.revisao } }];`, [Math.round((pPrep[0] + pIf[0]) / 2), Y_LOOP]);
  link('Stop?', 'New round', 'main', 1);
  link('New round', 'Prepare report');
  fecharEtapa();

  abrirEtapa('Output', 'The report shows up in the chat. `roteiro_markdown` has the whole run: save it in `execucoes/`.', 7);
  code('Final result', `
const s = $input.first().json;
const seg = Math.round((Date.now() - new Date(s.inicio).getTime()) / 1000);
const roteiro = s.roteiro.map(r => '## ' + r.etapa + '\\n\\n' + r.texto).join('\\n\\n---\\n\\n');
const cabecalho = '# CodeGuardian AI run (v${versao})\\n\\n' +
  '- Start: ' + s.inicio + '\\n- Duration: ' + seg + ' s\\n- Model: ${MODELOS_TXT}\\n' +
  '- Review rounds: ' + s.rodada + ' (max. ' + s.max_rodadas + ')\\n- Final verdict: ' + s.veredito + '\\n\\n' +
  '## Briefing\\n\\n' + s.briefing + '\\n\\n---\\n\\n';
return [{ json: { output: s.relatorio, veredito: s.veredito, rodadas: s.rodada, duracao_s: seg,
  roteiro_markdown: cabecalho + roteiro } }];`);
  link('Stop?', 'Final result', 'main', 0);
  fecharEtapa();

  if (v2) {
    nodes.push({ id: `n${++x}`, name: 'Orchestrator memory', type: '@n8n/n8n-nodes-langchain.memoryBufferWindow',
      typeVersion: 1.3, position: [pPlan[0] + 140, Y_SUB],
      parameters: { sessionIdType: 'customKey', sessionKey: '={{ "codeguardian-" + $execution.id }}', contextWindowLength: 4 } });
    ['1 · Orchestrator · Plan', '1 · Orchestrator · Arbitrate']
      .forEach(a => link('Orchestrator memory', a, 'ai_memory'));
  }

  const stickies = etapas.map((e, i) => ({
    id: `s${i + 1}`, name: `Stage ${i + 1}`, type: 'n8n-nodes-base.stickyNote', typeVersion: 1,
    position: [e.x0 - 60, Y_LOOP + (e.titulo.includes('loop') ? -40 : 80)],
    parameters: {
      content: `## ${e.titulo}\n${e.texto}`,
      width: e.x1 - e.x0 + 40,
      height: (Y_SUB + 160) - (Y_LOOP + (e.titulo.includes('loop') ? -40 : 80)),
      color: e.cor,
    },
  }));
  nodes.unshift(...stickies);

  const NUVEM = { gemini: { sufixo: '-gemini', etiqueta: 'Gemini', id: 'Gem' }, groq: { sufixo: '-groq', etiqueta: 'Groq', id: 'Groq' } }[PROVEDOR] || { sufixo: '', etiqueta: '', id: '' };
  const sufixo = NUVEM.sufixo + (RAPIDO ? '-rapido' : '');
  const etiqueta = [NUVEM.etiqueta, RAPIDO ? 'fast' : ''].filter(Boolean).join(', ');
  const wf = {
    id: `CodeGuardianAIv${versao}${NUVEM.id}${RAPIDO ? 'Rap' : ''}`,
    name: (v3 ? 'CodeGuardian AI v3' : v2 ? 'CodeGuardian AI v2' : 'CodeGuardian AI v1') + (etiqueta ? ` (${etiqueta})` : ''),
    nodes, connections,
    settings: { executionOrder: 'v1' },
    pinData: {},
  };
  const out = process.env.CG_SAIDA ? join(process.env.CG_SAIDA, `v${versao}${sufixo}.json`)
    : v3 ? join(ROOT, 'v3-discussion', `codeguardian-v3-draft${sufixo}.json`) : join(ROOT, 'workflows', `codeguardian-v${versao}${sufixo}.json`);
  writeFileSync(out, JSON.stringify(wf, null, 2));
  console.log('Gerado:', out, `(${nodes.length} nós, ${PROVEDOR}: ${MODELOS_TXT}, perfil ${PERFIL}, max_rodadas ${MAX_RODADAS})`);
}

if (process.argv[1] && join(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const versoes = process.env.CG_VERSAO ? [Number(process.env.CG_VERSAO)] : [1, 2];
  versoes.forEach(gerar);
}
export {
  ROOT, SYS, BRIEFING, FUNCOES, CHECAGEM, MODEL, MODEL_ESP, MODELOS_TXT, CRED, RAPIDO, MODO_RAPIDO, MAX_RODADAS, tokens, PROVEDOR,
  secao, itens, resumoDe, semArtigos, parecido, objecaoValida, checarArtigos,
};
