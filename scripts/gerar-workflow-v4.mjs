import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, SYS, BRIEFING, FUNCOES, CHECAGEM, MODEL, MODEL_ESP, MODELOS_TXT, CRED, MAX_RODADAS, tokens, PROVEDOR,
  semArtigos, parecido, objecaoValida, checarArtigos,
} from './gerar-workflow.mjs';

const GEMINI = PROVEDOR === 'gemini';
const GROQ = PROVEDOR === 'groq';
const NUVEM = GEMINI || GROQ;
const VARIANTE = GEMINI
  ? { arquivo: 'codeguardian-v4-gemini.json', id: 'CodeGuardianAIv4Gem', webhook: 'codeguardian-chat-v4-gemini', nome: ' (Gemini)' }
  : GROQ ? { arquivo: 'codeguardian-v4-groq.json', id: 'CodeGuardianAIv4Groq', webhook: 'codeguardian-chat-v4-groq', nome: ' (Groq)' }
  : { arquivo: 'codeguardian-v4.json', id: 'CodeGuardianAIv4', webhook: 'codeguardian-chat-v4', nome: '' };
const PADRAO = { atlas: MODEL, max: MODEL, especialistas: MODEL_ESP };

const tarefa = (f) => readFileSync(join(ROOT, 'v4-conversation', f), 'utf8').replace(/\r\n/g, '\n').trim();
const MESA = tarefa('round-table-task.txt');
const REPLICA = tarefa('reply-task.txt');
const REGRAS_ARB = tarefa('arbitrate-rules.txt');
const CORRECAO = tarefa('fix-task.txt');

const ESPECIALISTAS = [
  [2, 'Requirements', 'CLARA', SYS.req, 'Renan', false],
  [3, 'Architecture', 'TITO', SYS.arq, 'Arthur', false],
  [4, 'Code Practices', 'BETO', SYS.bp, 'João V. Nascimento', false],
  [5, 'Security', 'VERA', SYS.seg, 'Eduardo', false],
  [6, 'Testing', 'TESSA', SYS.tst, 'Matheus', true],
  [7, 'DevOps', 'DUDA', SYS.dev, 'João V. Miranda', true],
];
const NOMES = Object.fromEntries(ESPECIALISTAS.map(([, d, p]) => [d, p]));

function alvoDe(linha, nomes, eu) {
  const resto = String(linha).replace(/^([-*•]\s*)?[*_]*(OBJECT|AGREE|ACCEPT|DEFEND)[*_]*\s*/i, '').slice(0, 60);
  for (const [dim, nome] of Object.entries(nomes)) {
    if (new RegExp('\\b' + nome + '\\b', 'i').test(resto) || new RegExp('\\b' + dim + '\\b', 'i').test(resto)) return dim === eu ? null : dim;
  }
  return null;
}
function finaisProprios(texto, mine, outrosTexto) {
  const fin = secao(texto, 'Final findings');
  const meus = String(mine).split('\n').filter((l) => l.trim());
  const outros = String(outrosTexto).split('\n').filter((l) => /\[(HIGH|MEDIUM|LOW)\]/.test(l));
  const linhas = (fin ? itens(fin, 3, 220, true) : '').split('\n').filter((l) => /\[(HIGH|MEDIUM|LOW)\]/.test(l));
  const proprias = linhas.filter((l) => {
    const own = Math.max(0, ...meus.map((m) => parecido(l, m)));
    const other = Math.max(0, ...outros.map((o) => parecido(l, o)));
    return !(own < 0.35 && other >= 0.6);
  });
  return { proprias, copiadas: linhas.length - proprias.length };
}
function prepararMesa(s, nomes) {
  const limpo = (t) => semArtigos(t, s.briefing);
  const blocos = {};
  for (const b of String(s.pareceres).split(/\n(?=## )/)) {
    const m = b.trim().match(/^## (.+)\n([\s\S]*)$/);
    if (!m) continue;
    const [achados, gaps] = m[2].split(/\nGaps:\n/);
    blocos[m[1].trim()] = { achados: limpo(achados).trim(), gaps: limpo(gaps || '').trim() };
  }
  const areas = Object.keys(nomes).filter((r) => blocos[r]);
  const mesa = {};
  for (const r of Object.keys(nomes)) {
    const outras = areas.filter((o) => o !== r);
    mesa[r] = {
      mine: blocos[r] ? blocos[r].achados : 'No findings.',
      others: outras.map((o) => `## ${nomes[o]} (${o})\n${itens(blocos[o].achados, 2, 180, true)}`).join('\n'),
      othersFull: outras.map((o) => blocos[o].achados).join('\n'),
    };
  }
  const artigos = (String(s.pareceres) + s.resumos).length > (limpo(s.pareceres) + limpo(s.resumos)).length;
  return { ...s, mesa, blocos, resumos: limpo(s.resumos), canal: '', contra: {}, finais: {}, descartes: [],
    artigos_removidos: artigos ? 'Removed law article numbers that are not in the briefing.' : '' };
}
function salvarMesa(s, texto, rotulo, persona, nomes) {
  const t = semArtigos(texto, s.briefing);
  const linhas = t.split('\n').map((l) => l.trim());
  const objs = linhas.filter((l) => /^([-*•]\s*)?[*_]*OBJECT\b/i.test(l));
  const validas = objs.filter((l) => objecaoValida(l, s.briefing));
  const ditas = Object.values(s.contra).flat().map((o) => o.texto);
  const boas = validas.filter((l) => !ditas.some((d) => parecido(l, d) >= 0.7));
  const acordos = linhas.filter((l) => /^([-*•]\s*)?[*_]*AGREE\b/i.test(l)).slice(0, 1).map((l) => l.slice(0, 160));
  const descartes = [...s.descartes];
  if (objs.length > validas.length) descartes.push(`${persona}: ${objs.length - validas.length} objection(s) with no quote from the briefing and no constraint`);
  if (validas.length > boas.length) descartes.push(`${persona}: ${validas.length - boas.length} objection(s) repeating one already in the team channel`);
  const contra = { ...s.contra };
  for (const o of boas) {
    const alvo = alvoDe(o, nomes, rotulo) || '_atlas';
    contra[alvo] = [...(contra[alvo] || []), { de: persona, texto: o.replace(/^([-*•]\s*)/, '').replace(/\*\*/g, '').slice(0, 300) }];
  }
  const { proprias, copiadas } = finaisProprios(t, s.mesa[rotulo].mine, s.mesa[rotulo].othersFull);
  if (copiadas) descartes.push(`${persona}: ${copiadas} final finding(s) copied from another agent`);
  const falas = [...boas, ...acordos].map((l) => `- ${persona}: ${l.replace(/^([-*•]\s*)/, '').replace(/\*\*/g, '').slice(0, 260)}`);
  return { ...s, descartes, contra,
    canal: s.canal + (falas.length ? (s.canal ? '\n' : '') + falas.join('\n') : ''),
    finais: { ...s.finais, [rotulo]: proprias.length ? proprias.join('\n') : null },
    roteiro: [...s.roteiro, { etapa: `Round table · ${persona} (${rotulo})`, texto: String(texto) }] };
}
function aplicarMesa(s, nomes) {
  const respostas = {};
  for (const r of Object.keys(nomes)) if (s.contra[r] && s.contra[r].length) respostas[r] = s.contra[r].map((o) => `- ${o.de}: ${o.texto}`).join('\n');
  const quem = Object.keys(respostas).map((r) => nomes[r]);
  const filtros = [s.artigos_removidos, ...s.descartes.map((d) => 'Dropped by the code check: ' + d)].filter(Boolean).join('\n');
  return { ...s, respostas, resolvidos: [], pendentes: (s.contra._atlas || []).map((o) => `- ${o.de} (no agent named): ${o.texto}`),
    roteiro: [...s.roteiro, { etapa: 'Round table · result', texto: 'Team channel:\n' + (s.canal || '(no comment passed the code check)') + '\n\n'
      + (quem.length ? 'Must reply: ' + quem.join(', ') : 'Nobody was challenged: no replies needed.') + (filtros ? '\n\n' + filtros : '') }] };
}
function salvarResposta(s, texto, rotulo, persona, nomes) {
  const t = semArtigos(texto, s.briefing);
  const respostas = t.split('\n').map((l) => l.trim()).filter((l) => /^([-*•]\s*)?[*_]*(ACCEPT|DEFEND)\b/i.test(l));
  const limpa = (l) => l.replace(/^([-*•]\s*)/, '').replace(/\*\*/g, '').slice(0, 240);
  const resolvidos = [...s.resolvidos], pendentes = [...s.pendentes], aceitas = [...(s.aceitas || [])];
  const vazias = new Set(['object', 'objects', 'objection', 'accept', 'accepted', 'defend', 'agree', 'briefing', 'which', 'that', 'this', 'with', 'from',
    'have', 'will', 'would', 'should', 'must', 'their', 'there', 'about', 'into', 'only', 'also', 'more', 'than', 'when', 'what', 'they', 'them',
    'because', 'finding', 'findings', 'implement', 'implementing', 'using', 'ensure', 'risk', 'risks', 'lack', 'lacks', 'missing', 'need', 'needs',
    'says', 'states', 'stated', 'explicitly', 'contradicts', 'specifies', 'instead', 'drop', 'dropping', 'requirement', 'recommendation',
    ...Object.values(nomes).map((n) => n.toLowerCase())]);
  const termos = (t) => new Set(String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 3 && !vazias.has(w)));
  (s.contra[rotulo] || []).forEach((o, i) => {
    const r = respostas.find((l) => new RegExp('\\b' + o.de + '\\b', 'i').test(l)) || respostas[i];
    const aceita = r && /^([-*•]\s*)?[*_]*ACCEPT\b/i.test(r);
    const alvo = termos(o.texto);
    const sobre = r && [...termos(r)].some((w) => alvo.has(w));
    if (aceita && sobre && parecido(r, o.texto) >= 0.15) {
      resolvidos.push(`- ${persona} accepted ${o.de}'s objection: ${limpa(r)}`);
      aceitas.push({ agente: persona, objecao: o.texto });
    }
    else pendentes.push(`- ${o.de} objected to ${persona}: ${o.texto}\n  ${persona} ${aceita ? 'answered about something else: ' + limpa(r) : r ? 'defended: ' + limpa(r) : 'did not answer.'}`);
  });
  const { proprias, copiadas } = finaisProprios(t, s.mesa[rotulo].mine, s.mesa[rotulo].othersFull);
  const descartes = [...s.descartes];
  if (copiadas) descartes.push(`${persona} (reply): ${copiadas} final finding(s) copied from another agent`);
  return { ...s, resolvidos, pendentes, descartes, aceitas,
    finais: proprias.length ? { ...s.finais, [rotulo]: proprias.join('\n') } : s.finais,
    roteiro: [...s.roteiro, { etapa: `Reply · ${persona} (${rotulo})`, texto: String(texto) }] };
}
function aplicarRespostas(s, nomes) {
  const areas = Object.keys(nomes).filter((r) => s.blocos[r]);
  const aceitasDe = (r) => (s.aceitas || []).filter((a) => a.agente === nomes[r]).map((a) => a.objecao);
  const voltaram = [];
  const prob = (l) => String(l).split(/→|->/)[0].replace(/\(Briefing:[^)]*\)/gi, '');
  const rec = (l) => String(l).split(/→|->/)[1] || '';
  const mantido = (h, l) => Math.max(parecido(l, h), parecido(prob(l), prob(h)), parecido(rec(l), rec(h))) >= 0.4;
  const sev = (l) => (/\[HIGH\]|\bHIGH\b/.test(l) ? 0 : /\[MEDIUM\]|\bMEDIUM\b/.test(l) ? 1 : 2);
  const finalDe = (r) => {
    const fin = s.finais[r];
    if (!fin) return s.blocos[r].achados;
    const linhas = fin.split('\n');
    const altas = s.blocos[r].achados.split('\n').filter((l) => /\[HIGH\]|\bHIGH\b/.test(l));
    const faltam = altas.filter((h) => !linhas.some((l) => mantido(h, l)) && !aceitasDe(r).some((o) => parecido(h, o) >= 0.4));
    if (faltam.length) voltaram.push(`${nomes[r]}: ${faltam.length} HIGH finding(s) of its own review put back`);
    return [...linhas, ...faltam].map((l, i) => [l, i]).sort((a, b) => sev(a[0]) - sev(b[0]) || a[1] - b[1]).slice(0, 3).map((x) => x[0]).join('\n');
  };
  const finais = Object.fromEntries(areas.map((r) => [r, finalDe(r)]));
  const pareceres = '\n\n' + areas.map((r) => `## ${r}\n` + finais[r] + (s.blocos[r].gaps ? '\nGaps:\n' + s.blocos[r].gaps : '')).join('\n\n');
  const pendentes = [...s.pendentes];
  if (orcamentoLimitado(s.briefing)) {
    for (const r of areas) for (const l of finais[r].split('\n')) {
      const caro = caroDemais(l);
      if (caro) pendentes.push(`- The workflow (budget check) objected to ${nomes[r]}: "${caro}" | the briefing says "limited budget"\n  ${nomes[r]}'s finding: ${l.replace(/\*\*/g, '').slice(0, 200)}`);
    }
  }
  const pontos = pendentes.length ? 'Conflicts the specialists could not resolve:\n' + pendentes.join('\n') : '';
  const extra = [...s.descartes.filter((d) => d.includes('(reply)')).map((d) => 'Dropped by the code check: ' + d),
    ...voltaram.map((v) => 'Kept by the code check: ' + v)].join('\n');
  const texto = (s.resolvidos.length ? 'Resolved between the agents:\n' + s.resolvidos.join('\n') : 'Nothing was resolved between the agents.')
    + '\n\n' + (pontos || 'No conflicts left for ATLAS: the arbitration is skipped.') + (extra ? '\n\n' + extra : '');
  return { ...s, pareceres, pontos, pendentes, conflitos: pendentes.length,
    decisoes: pendentes.length ? '' : 'No conflicts: the specialists resolved them at the round table.',
    roteiro: [...s.roteiro, { etapa: 'Conversation · result', texto }] };
}
function orcamentoLimitado(briefing) {
  return /\b(limited|low|tight|small|reduced)\s+budget\b/i.test(String(briefing));
}
function caroDemais(texto) {
  const RE = /\b(multi-?region\w*(\s+cloud)?|multi-?cloud|auto-?scal\w*|kubernetes|k8s|microservices?|cloud-native\s*\w*|redundant cloud|(migrat\w*|mov\w*)\s+(it\s+|everything\s+)?to\s+(a\s+|the\s+)?([\w-]+\s+){0,2}cloud)\b/i;
  const NEGA_ANTES = /\b(no|not|avoid|avoiding|without|instead of|rather than|skip|drop|never|unlike)\s+(\S+\s+){0,4}$/i;
  const REJEITA = /\b(unfeasible|infeasible|not feasible|unaffordable|not affordable|too (costly|expensive)|beyond the budget|exceeds? the budget|out of (the )?budget|cannot afford|prohibit\w*|rejected|unnecessary|overkill)\b/i;
  for (const frase of String(texto).split(/[.;|\n]+/)) {
    const m = frase.match(RE);
    if (!m) continue;
    if (NEGA_ANTES.test(frase.slice(0, m.index)) || REJEITA.test(frase)) continue;
    return m[0];
  }
  return null;
}
function decisoesNoEscopo(texto, pontos, nomes) {
  const vazias = new Set(['conflict', 'conflicts', 'decision', 'reason', 'constraints', 'constraint', 'budget', 'limited', 'team', 'size', 'deadline',
    'cost', 'costs', 'cheap', 'cheaper', 'cheapest', 'requirements', 'architecture', 'security', 'testing', 'devops', 'code', 'practices', 'workflow',
    'check', 'objected', 'finding', 'findings', 'briefing', 'says', 'with', 'that', 'this', 'from', 'which', 'only', 'will', 'would', 'should', 'must',
    'their', 'there', 'into', 'also', 'more', 'than', 'when', 'what', 'they', 'them', 'because', 'implement', 'ensure', 'risk', 'risks', 'lack',
    'lacks', 'need', 'needs', 'change', 'removes', 'fits', 'within', 'under', 'specialists', 'could', 'resolve', 'high', 'medium',
    ...nomes.map((n) => n.toLowerCase())]);
  const termos = (t) => new Set(String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 3 && !vazias.has(w)));
  const alvo = termos(pontos);
  const blocos = String(texto).split(/\n(?=\s*[*_#\s]*CONFLICT\s*:)/i);
  const ficam = [], fora = [];
  let melhor = null;
  for (const b of blocos) {
    if (!/CONFLICT\s*:/i.test(b)) { ficam.push(b); continue; }
    const comum = [...termos(b)].filter((w) => alvo.has(w)).length;
    if (!melhor || comum > melhor.comum) melhor = { b, comum };
    if (comum >= 2) ficam.push(b); else fora.push(b.replace(/\s+/g, ' ').trim());
  }
  if (melhor && !ficam.some((b) => /CONFLICT\s*:/i.test(b))) { ficam.push(melhor.b); fora.splice(fora.indexOf(melhor.b.replace(/\s+/g, ' ').trim()), 1); }
  return { texto: ficam.join('\n'), fora };
}
function checarOrcamento(relatorio, briefing) {
  if (!orcamentoLimitado(briefing)) return { ok: true, linha: 'f) ok (automatic check): the briefing sets no budget limit.' };
  const achados = [...new Set(String(relatorio).split('\n').map(caroDemais).filter(Boolean))];
  return achados.length
    ? { ok: false, linha: `f) fail (automatic check): the report recommends "${achados.join('", "')}", but the briefing says "limited budget"; recommend the cheapest change that removes the risk.` }
    : { ok: true, linha: 'f) ok (automatic check): no recommendation beyond the limited budget.' };
}
const CONVERSA = FUNCOES + '\n' + [semArtigos, parecido, objecaoValida, orcamentoLimitado, caroDemais, alvoDe, finaisProprios, prepararMesa, salvarMesa, aplicarMesa, salvarResposta, aplicarRespostas]
  .map((f) => f.toString()).join('\n');

const nodes = [];
const connections = {};
let x = 0;
const link = (from, to, type = 'main', outIndex = 0) => {
  connections[from] ??= {};
  connections[from][type] ??= [];
  while (connections[from][type].length <= outIndex) connections[from][type].push([]);
  connections[from][type][outIndex].push({ node: to, type, index: 0 });
};
const code = (name, js, pos) => nodes.push({ id: `n${++x}`, name, type: 'n8n-nodes-base.code', typeVersion: 2, position: pos,
  parameters: { mode: 'runOnceForAllItems', jsCode: js } });
const modeloDe = (papel) => papel === 'atlas' || papel === 'max'
  ? `={{ ($json.modelos || {}).${papel} || ${JSON.stringify(PADRAO[papel])} }}`
  : `={{ ($json.modelos || {})[${JSON.stringify(papel)}] || ($json.modelos || {}).especialistas || ${JSON.stringify(PADRAO.especialistas)} }}`;
const extraGemma = (papel) => `={{ JSON.stringify(String(${modeloDe(papel).slice(3, -2).trim()}).startsWith('gemma') ? { reasoning_effort: 'minimal' } : {}) }}`;
const extraGroq = (papel) => `={{ JSON.stringify(String(${modeloDe(papel).slice(3, -2).trim()}).startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}) }}`;
const llm = (name, temperature, maxTokens, papel, pos) => nodes.push({ id: `n${++x}`, name, type: '@n8n/n8n-nodes-langchain.lmChatOpenAi', typeVersion: 1.2, position: pos,
  parameters: { model: { __rl: true, mode: 'id', value: modeloDe(papel) },
    options: { temperature, maxTokens: tokens(maxTokens), timeout: NUVEM ? 180000 : 900000, maxRetries: NUVEM ? 6 : 1, ...(GEMINI ? { extraBody: extraGemma(papel) } : GROQ ? { extraBody: extraGroq(papel) } : {}) } },
  credentials: { openAiApi: CRED } });
const memoria = (name, chave, janela, pos) => nodes.push({ id: `n${++x}`, name, type: '@n8n/n8n-nodes-langchain.memoryBufferWindow', typeVersion: 1.3, position: pos,
  parameters: { sessionIdType: 'customKey', sessionKey: `={{ "codeguardian-" + $execution.id + "-${chave}" }}`, contextWindowLength: janela } });
const TENTATIVAS = 30;
const RETRY_DX = Number(process.env.CG_RETRY_DX ?? 330), RETRY_DY = Number(process.env.CG_RETRY_DY ?? 130);
const agente = (name, systemMessage, text, pos, llmNome, memNome) => {
  nodes.push({ id: `n${++x}`, name, type: '@n8n/n8n-nodes-langchain.agent', typeVersion: 3.1, position: pos,
    ...(NUVEM ? { onError: 'continueErrorOutput' } : {}),
    parameters: { promptType: 'define', text, options: { systemMessage, maxIterations: 3 } } });
  link(llmNome, name, 'ai_languageModel');
  if (memNome) link(memNome, name, 'ai_memory');
  if (!NUVEM) return;
  const volta = `↻ ${name}`;
  code(volta, `
const it = $input.first().json;
const n = (it._tentativa || 1) + 1;
if (n > ${TENTATIVAS}) throw new Error(${JSON.stringify(name)} + ': the model did not answer after ${TENTATIVAS} tries. Last error: ' + String(it.error || '').slice(0, 200));
await new Promise((r) => setTimeout(r, Math.min(30000, 4000 * (n - 1))));
const { error, _tentativa, ...estado } = it;
return [{ json: { ...estado, _tentativa: n } }];`, [pos[0] + RETRY_DX, pos[1] + RETRY_DY]);
  link(name, volta, 'main', 1);
  link(volta, name);
};
const se = (name, expr, pos) => nodes.push({ id: `n${++x}`, name, type: 'n8n-nodes-base.if', typeVersion: 2.2, position: pos,
  parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
    conditions: [{ id: 'c1', leftValue: expr, rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} } });

const LANE = 360, SUB = 200;
const yLane = (i) => i * LANE;
const Y_MAX = yLane(7);
const COL = { entrada: 0, plano: 620, parecer: 1320, mesa: 2060, replica: 2880, arbitra: 4020, relatorio: 4800, revisao: 5680 };

nodes.push({ id: `n${++x}`, name: 'Chat', type: '@n8n/n8n-nodes-langchain.chatTrigger', typeVersion: 1.1, position: [COL.entrada, yLane(0)],
  webhookId: VARIANTE.webhook, parameters: { public: true, mode: 'webhook', options: { responseMode: 'lastNode', allowedOrigins: '*' } } });
nodes.push({ id: `n${++x}`, name: 'Manual test', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [COL.entrada, yLane(0) + SUB], parameters: {} });
code('Initial state', `
const BRIEFING_PADRAO = ${JSON.stringify(BRIEFING)};
const PADRAO = ${JSON.stringify(PADRAO)};
const corpo = $input.first().json || {};
const entrada = corpo.chatInput;
const meta = (corpo.metadata && typeof corpo.metadata === 'object') ? corpo.metadata : {};
const modelos = { ...PADRAO };
for (const [k, v] of Object.entries(meta.modelos || {})) if (typeof v === 'string' && v.trim() && v.length < 120) modelos[k] = v.trim();
const mr = Number(meta.max_rodadas);
return [{ json: {
  briefing: (typeof entrada === 'string' && entrada.trim().length > 40) ? entrada.trim() : BRIEFING_PADRAO,
  rodada: 0, max_rodadas: Number.isInteger(mr) && mr >= 0 && mr <= 2 ? mr : ${MAX_RODADAS},
  modelos, provedor: ${JSON.stringify(PROVEDOR)},
  resumos: '', pontos: '', pareceres: '', decisoes: '', feedback: '',
  inicio: new Date().toISOString(), roteiro: [],
}}];`, [COL.entrada + 260, yLane(0)]);
link('Chat', 'Initial state'); link('Manual test', 'Initial state');

llm('LLM · ATLAS', 0.2, 1300, 'atlas', [COL.plano, yLane(0) + SUB]);
memoria('Memory · ATLAS', 'atlas', 2, [COL.plano + 160, yLane(0) + SUB]);
agente('1 · ATLAS · Plan', SYS.orq, '=TASK: PLAN\n#BRIEFING\n{{ $json.briefing }}\n#BRIEFING', [COL.plano, yLane(0)], 'LLM · ATLAS', 'Memory · ATLAS');
link('Initial state', '1 · ATLAS · Plan');
code('Save plan', `
const s = $('Initial state').first().json;
const plano = $input.first().json.output;
return [{ json: { ...s, plano, roteiro: [...s.roteiro, { etapa: 'ATLAS · Plan', texto: plano }] } }];`, [COL.plano + 300, yLane(0)]);
link('1 · ATLAS · Plan', 'Save plan');

const PARECER_SOZINHO = `=#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#PLAN\n{{ $json.plano }}\n#PLAN\n#PREVIOUS_SUMMARIES\nNot used in this step: analyze only your own dimension, without looking at the others.\n#PREVIOUS_SUMMARIES`;
const PARECER_COM_RESUMOS = `=#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#PLAN\n{{ $json.plano }}\n#PLAN\n#PREVIOUS_SUMMARIES\n{{ $json.resumos || 'You are the first specialist.' }}\n#PREVIOUS_SUMMARIES`;
let anterior = 'Save plan';
ESPECIALISTAS.forEach(([n, dim, persona, sys, , leResumos], i) => {
  const y = yLane(i + 1);
  llm(`LLM · ${persona}`, 0.3, 1300, persona, [COL.parecer, y + SUB]);
  memoria(`Memory · ${persona}`, persona.toLowerCase(), 3, [COL.parecer + 160, y + SUB]);
  const no = `${n} · ${dim} (${persona})`;
  agente(no, sys, leResumos ? PARECER_COM_RESUMOS : PARECER_SOZINHO, [COL.parecer, y], `LLM · ${persona}`, `Memory · ${persona}`);
  link(anterior, no);
  code(`Save ${dim}`, `${FUNCOES}
const s = $('${anterior}').first().json;
const parecer = $input.first().json.output || '';
const achados = secao(parecer, 'Findings');
const lacunas = secao(parecer, 'gaps');
const pontos = secao(parecer, 'Points of attention');
const compacto = '## ${dim}\\n' + itens(achados || parecer, 3, 220, true) + (lacunas ? '\\nGaps:\\n' + itens(lacunas, 2, 160) : '');
return [{ json: { ...s,
  resumos: s.resumos + '\\n- ${dim}: ' + resumoDe(parecer),
  pontos: s.pontos + (pontos ? '\\n[${dim}]\\n' + pontos : ''),
  pareceres: s.pareceres + '\\n\\n' + compacto,
  roteiro: [...s.roteiro, { etapa: '${persona} · Review (${dim})', texto: parecer }] } }];`, [COL.parecer + 300, y]);
  link(no, `Save ${dim}`);
  anterior = `Save ${dim}`;
});

code('Prepare round table', `${CONVERSA}
const s = $('${anterior}').first().json;
return [{ json: prepararMesa(s, ${JSON.stringify(NOMES)}) }];`, [COL.mesa - 200, yLane(1) - 160]);
link(anterior, 'Prepare round table');
anterior = 'Prepare round table';
ESPECIALISTAS.forEach(([, dim, persona], i) => {
  const y = yLane(i + 1);
  const no = `${persona} · Round table`;
  agente(no, ESPECIALISTAS[i][3],
    `=TASK: ROUND TABLE\n#OTHER_FINDINGS\n{{ $json.mesa[${JSON.stringify(dim)}].others }}\n#OTHER_FINDINGS\n#TEAM_CHANNEL\n{{ $json.canal || 'Nobody spoke yet: you are the first.' }}\n#TEAM_CHANNEL\n${MESA}`,
    [COL.mesa, y], `LLM · ${persona}`, `Memory · ${persona}`);
  link(anterior, no);
  code(`Save round table · ${persona}`, `${CONVERSA}
const s = $('${anterior}').first().json;
return [{ json: salvarMesa(s, $input.first().json.output || '', ${JSON.stringify(dim)}, ${JSON.stringify(persona)}, ${JSON.stringify(NOMES)}) }];`, [COL.mesa + 300, y]);
  link(no, `Save round table · ${persona}`);
  anterior = `Save round table · ${persona}`;
});
code('Apply round table', `${CONVERSA}
const s = $input.first().json;
return [{ json: aplicarMesa(s, ${JSON.stringify(NOMES)}) }];`, [COL.replica - 220, yLane(1) - 160]);
link(anterior, 'Apply round table');

ESPECIALISTAS.forEach(([, dim, persona], i) => {
  const y = yLane(i + 1);
  const pergunta = `${persona} challenged?`;
  se(pergunta, `={{ !!($json.respostas || {})[${JSON.stringify(dim)}] }}`, [COL.replica, y]);
  if (i === 0) link('Apply round table', pergunta);
  else link(`Save reply · ${ESPECIALISTAS[i - 1][2]}`, pergunta);
  const no = `${persona} · Reply`;
  agente(no, ESPECIALISTAS[i][3],
    `=TASK: REPLY\n#OBJECTIONS_TO_YOU\n{{ $json.respostas[${JSON.stringify(dim)}] }}\n#OBJECTIONS_TO_YOU\n${REPLICA}`,
    [COL.replica + 240, y], `LLM · ${persona}`, `Memory · ${persona}`);
  link(pergunta, no, 'main', 0);
  code(`Save reply · ${persona}`, `${CONVERSA}
const s = $('${pergunta}').first().json;
return [{ json: salvarResposta(s, $input.first().json.output || '', ${JSON.stringify(dim)}, ${JSON.stringify(persona)}, ${JSON.stringify(NOMES)}) }];`, [COL.replica + 540, y]);
  link(no, `Save reply · ${persona}`);
});
ESPECIALISTAS.forEach(([, , persona], i) => {
  const prox = i < ESPECIALISTAS.length - 1 ? `${ESPECIALISTAS[i + 1][2]} challenged?` : 'Apply replies';
  link(`${persona} challenged?`, prox, 'main', 1);
});
code('Apply replies', `${CONVERSA}
const s = $input.first().json;
return [{ json: aplicarRespostas(s, ${JSON.stringify(NOMES)}) }];`, [COL.replica + 800, yLane(6) + 160]);
link(`Save reply · ${ESPECIALISTAS[5][2]}`, 'Apply replies');

se('Conflicts left?', '={{ $json.conflitos > 0 }}', [COL.arbitra - 300, yLane(0)]);
link('Apply replies', 'Conflicts left?');
agente('1 · ATLAS · Arbitrate', SYS.orq,
  `=TASK: ARBITRATE\n#PLAN\n{{ $json.plano }}\n#PLAN\n#SUMMARIES\n{{ $json.resumos }}\n#SUMMARIES\n#POINTS_OF_ATTENTION\n{{ $json.pontos }}\n#POINTS_OF_ATTENTION\n${REGRAS_ARB}`,
  [COL.arbitra, yLane(0)], 'LLM · ATLAS', 'Memory · ATLAS');
link('Conflicts left?', '1 · ATLAS · Arbitrate', 'main', 0);
code('Save decisions', `${decisoesNoEscopo.toString()}
const s = $('Conflicts left?').first().json;
const linhas = String($input.first().json.output || '').split('\\n')
  .filter(l => !/^\\s*(VERDICT|TASK)\\s*:/i.test(l))
  .filter((l, _, all) => !(/^\\s*No conflicts\\.?\\s*$/i.test(l) && all.some(x => /^\\s*CONFLICT\\s*:/i.test(x))));
const { texto, fora } = decisoesNoEscopo(linhas.join('\\n'), s.pontos, ${JSON.stringify(Object.values(NOMES))});
const decisoes = texto.trim() || 'No conflicts';
const nota = fora.length ? '\\n\\nDropped by the code check: ' + fora.length + ' decision(s) about something that was not a conflict: ' + fora.map(d => '"' + d.slice(0, 90) + '"').join('; ') : '';
return [{ json: { ...s, decisoes, roteiro: [...s.roteiro, { etapa: 'ATLAS · Arbitrate', texto: decisoes + nota }] } }];`, [COL.arbitra + 300, yLane(0)]);
link('1 · ATLAS · Arbitrate', 'Save decisions');

code('Prepare report', `
const s = $input.first().json;
const msg_max = s.rodada === 0
  ? '#BRIEFING\\n' + s.briefing + '\\n#BRIEFING\\n#REVIEWS\\n' + s.pareceres + '\\n#REVIEWS\\n#DECISIONS\\n' + (s.decisoes || 'No conflicts') + '\\n#DECISIONS'
  : 'TASK: FIX\\n#FEEDBACK\\n' + s.feedback + '\\n#FEEDBACK\\n' + ${JSON.stringify(CORRECAO)};
return [{ json: { ...s, msg_max } }];`, [COL.relatorio - 300, Y_MAX]);
link('Save decisions', 'Prepare report');
link('Conflicts left?', 'Prepare report', 'main', 1);
llm('LLM · MAX', 0.3, 1700, 'max', [COL.relatorio, Y_MAX + SUB]);
memoria('Memory · MAX', 'max', 2, [COL.relatorio + 160, Y_MAX + SUB]);
agente('8 · Report (MAX)', SYS.rel, '={{ $json.msg_max }}', [COL.relatorio, Y_MAX], 'LLM · MAX', 'Memory · MAX');
link('Prepare report', '8 · Report (MAX)');
code('Save report', `${semArtigos.toString()}
const s = $('Prepare report').first().json;
const bruto = String($input.first().json.output || '');
const relatorio = semArtigos(bruto, s.briefing);
const nota = relatorio.length < bruto.length ? '\\n\\n> Code check: law article numbers that are not in the briefing were removed from this report.' : '';
return [{ json: { ...s, relatorio, roteiro: [...s.roteiro, { etapa: 'MAX · Report (round ' + s.rodada + ')', texto: relatorio + nota }] } }];`, [COL.relatorio + 300, Y_MAX]);
link('8 · Report (MAX)', 'Save report');

llm('LLM · ATLAS review', 0.1, 450, 'atlas', [COL.revisao, yLane(0) + SUB]);
agente('1 · ATLAS · Review', SYS.orq,
  `=TASK: REVIEW\n#BRIEFING\n{{ $json.briefing }}\n#BRIEFING\n#REVIEWS\n{{ $json.pareceres }}\n#REVIEWS\n#DECISIONS\n{{ $json.decisoes || 'No conflicts' }}\n#DECISIONS\n#REPORT\n{{ $json.relatorio }}\n#REPORT`,
  [COL.revisao, yLane(0)], 'LLM · ATLAS review', null);
link('Save report', '1 · ATLAS · Review');

code('Evaluate verdict', `${CHECAGEM}
${[semArtigos, checarArtigos, orcamentoLimitado, caroDemais, checarOrcamento].map((f) => f.toString()).join('\n')}
const s = $('Save report').first().json;
const auto = [checarNotas(s.relatorio), checarArtigos(s.relatorio, s.briefing), checarOrcamento(s.relatorio, s.briefing)];
const bruto = String($input.first().json.output || '').split('\\n').filter(l => !/^\\s*[*_]*[aef]\\)/i.test(l)).join('\\n').trim();
const doModelo = revisarItemC(bruto, s.relatorio, [s.briefing, s.pareceres, s.decisoes || ''].join('\\n'));
const limpo = doModelo.replace(/[*#_]/g, '').toUpperCase().replace(/OK\\s*\\|\\s*FAIL\\s*:?/g, '');
const m = limpo.match(/VERDICT\\s*:?\\s*(APPROVED|REVISE)/) || limpo.match(/\\b(APPROVED|REVISE)\\b/);
const respondidos = (limpo.match(/^\\s*[B-D]\\)\\s*:?\\s*(OK|FAIL)/gm) || []).length;
const falhas = (limpo.match(/^\\s*[B-D]\\)\\s*:?\\s*FAIL/gm) || []).length + auto.filter(x => !x.ok).length;
const veredito = falhas > 0 ? 'REVISE' : respondidos >= 3 ? 'APPROVED' : (m && m[1] === 'APPROVED' ? 'APPROVED' : 'REVISE');
const revisao = auto.map(x => x.linha).join('\\n') + '\\n' + doModelo.replace(/^(.*VERDICT\\W*)(APPROVED|REVISE)\\b(.*)$/im,
  (t, a, v, b) => v === veredito ? t : a + veredito + b.trimEnd() + ' (decided by the workflow from the checklist; the model wrote ' + v + ')');
const parar = veredito === 'APPROVED' || s.rodada >= s.max_rodadas;
return [{ json: { ...s, veredito, parar, revisao,
  roteiro: [...s.roteiro, { etapa: 'ATLAS · Review (round ' + s.rodada + ') → ' + veredito, texto: revisao }] } }];`, [COL.revisao + 300, yLane(0)]);
link('1 · ATLAS · Review', 'Evaluate verdict');
se('Stop?', '={{ $json.parar }}', [COL.revisao + 560, yLane(0)]);
link('Evaluate verdict', 'Stop?');
code('New round', `
const s = $input.first().json;
return [{ json: { ...s, rodada: s.rodada + 1, feedback: s.revisao } }];`, [COL.revisao + 560, Y_MAX]);
link('Stop?', 'New round', 'main', 1);
link('New round', 'Prepare report');
code('Final result', `
const s = $input.first().json;
const seg = Math.round((Date.now() - new Date(s.inicio).getTime()) / 1000);
const roteiro = s.roteiro.map(r => '## ' + r.etapa + '\\n\\n' + r.texto).join('\\n\\n---\\n\\n');
const m = s.modelos || {};
const esp = ['CLARA', 'TITO', 'BETO', 'VERA', 'TESSA', 'DUDA'].map(p => p + ' ' + (m[p] || m.especialistas)).join(', ');
const cabecalho = '# CodeGuardian AI run (v4)\\n\\n- Start: ' + s.inicio + '\\n- Duration: ' + seg + ' s\\n- Provider: ' + s.provedor +
  '\\n- Models: ATLAS ' + m.atlas + ', MAX ' + m.max + ', specialists: ' + esp + '\\n' +
  '- Review rounds: ' + s.rodada + ' (max. ' + s.max_rodadas + ')\\n- Final verdict: ' + s.veredito + '\\n\\n## Briefing\\n\\n' + s.briefing + '\\n\\n---\\n\\n';
return [{ json: { output: s.relatorio, veredito: s.veredito, rodadas: s.rodada, max_rodadas: s.max_rodadas, duracao_s: seg, inicio: s.inicio,
  execucao: $execution.id, provedor: s.provedor, modelos: m,
  briefing: s.briefing, passos: s.roteiro, roteiro_markdown: cabecalho + roteiro } }];`, [COL.revisao + 820, yLane(0)]);
link('Stop?', 'Final result', 'main', 0);

const altura = Y_MAX + SUB + 260 + 220;
const fase = (i, titulo, texto, x0, x1, cor) => nodes.unshift({ id: `s${i}`, name: `Phase ${i}`, type: 'n8n-nodes-base.stickyNote', typeVersion: 1,
  position: [x0, -280], parameters: { content: `## ${titulo}\n${texto}`, width: x1 - x0, height: altura, color: cor } });
fase(1, 'Input', 'Chat or front-end. Manual test also works.', COL.entrada - 60, COL.plano - 80, 7);
fase(2, '1. ATLAS plan', 'ATLAS memory keeps the plan for the arbitration step.', COL.plano - 60, COL.parecer - 80, 4);
fase(3, '2. Specialist reviews', 'Each specialist runs alone and has its own memory (briefing, plan and review).', COL.parecer - 60, COL.mesa - 260, 6);
fase(4, '3. Round table', 'One at a time. Each one reads the team channel and agrees or objects. Code nodes remove copies, objections without a quote and law articles that are not in the briefing.', COL.mesa - 240, COL.replica - 260, 5);
fase(5, '4. Replies', 'Only challenged agents answer (ACCEPT or DEFEND). Settled points do not go to ATLAS.', COL.replica - 240, COL.arbitra - 340, 3);
fase(6, '5. Arbitration', 'Skipped when there is no conflict left.', COL.arbitra - 320, COL.relatorio - 340, 4);
fase(7, '6. Report and review', `MAX writes the report and ATLAS reviews it. On a fix round MAX only gets ATLAS's request (the rest is in its memory). Up to ${MAX_RODADAS} fix round by default (0 to 2 from the front-end), limited by a counter.`, COL.relatorio - 320, COL.revisao + 1100, 2);

const SEM_PENSAR = "const semPensar = (t) => String(t || '').replace(/<(thought|think)>[\\s\\S]*?<\\/\\1>/g, '').replace(/<(thought|think)>[\\s\\S]*$/, '').trim();\n";
for (const n of nodes) {
  if (n.type !== 'n8n-nodes-base.code' || !n.parameters.jsCode.includes('$input.first().json.output')) continue;
  n.parameters.jsCode = SEM_PENSAR + n.parameters.jsCode.split('$input.first().json.output').join('semPensar($input.first().json.output)');
}

const wf = {
  id: VARIANTE.id,
  name: 'CodeGuardian AI v4' + VARIANTE.nome,
  nodes, connections,
  settings: { executionOrder: 'v1' },
  pinData: {},
};
const out = join(ROOT, 'workflows', VARIANTE.arquivo);
writeFileSync(out, JSON.stringify(wf, null, 2));
console.log('Gerado:', out, `(${nodes.length} nós: ${nodes.filter((n) => n.type.includes('.agent')).length} chamadas de agente possíveis, ${nodes.filter((n) => n.type.includes('memoryBuffer')).length} memórias)`);
