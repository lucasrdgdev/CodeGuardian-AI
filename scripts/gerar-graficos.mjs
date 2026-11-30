import { writeFileSync, mkdirSync, existsSync, readFileSync, unlinkSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { executionFlow } from '../frontend/n8n-db.mjs';
import { metrics } from '../frontend/evidence.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'v4-conversation', 'graficos');
mkdirSync(OUT, { recursive: true });
const DEF = join(ROOT, 'v4-conversation', 'runs', 'defeitos-plantados-resultado.json');

const W = 1600, H = 900, ML = 90;
const C = { ink: '#1f1f1d', sub: '#52514e', muted: '#898781', grid: '#e1e0d9', base: '#c3c2b7', gray: '#bdbcb4', light: '#e7e6e0', accent: '#2a78d6', lost: '#eb6834', bg: '#ffffff', dot: '#6f6e69' };
const FONT = `font-family="'Segoe UI', system-ui, -apple-system, Arial, sans-serif"`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const txt = (x, y, s, { size = 24, fill = C.ink, weight = 400, anchor = 'start', extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
const fmtMin = (s) => (s < 120 ? `${Math.round(s)} s` : `${(s / 60).toFixed(s < 600 ? 1 : 0).replace('.', ',')} min`);
const quebra = (s, max = 62) => s.split(' ').reduce((ls, w) => { const t = (ls[ls.length - 1] + ' ' + w).trim(); if (t.length > max && ls[ls.length - 1]) ls.push(w); else ls[ls.length - 1] = t; return ls; }, ['']);
const svg = (titulo, subtitulo, corpo, fonte) => {
  const tl = quebra(titulo), dy = (tl.length - 1) * 54;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${FONT}>
<rect width="${W}" height="${H}" fill="${C.bg}"/>
${tl.map((l, i) => txt(ML, 92 + i * 54, l, { size: 44, weight: 600 })).join('')}
${subtitulo ? txt(ML, 140 + dy, subtitulo, { size: 26, fill: C.sub }) : ''}
<g transform="translate(0,${dy})">${corpo}</g>
${txt(ML, H - 34, fonte, { size: 18, fill: C.muted })}
</svg>`;
};

function barras({ rows, max, x0 = 520, y0 = 220, bh = 54, gap = 34, unit = (v) => v, width = 860 }) {
  let out = '';
  rows.forEach((r, i) => {
    const y = y0 + i * (bh + gap);
    out += txt(x0 - 24, y + bh / 2 + 9, r.label, { size: 26, fill: r.accent ? C.ink : C.sub, weight: r.accent ? 600 : 400, anchor: 'end' });
    let x = x0;
    const segs = r.segments || [{ value: r.value, color: r.accent ? C.accent : C.gray }];
    segs.forEach((s, j) => {
      const w = Math.max(s.value > 0 ? 4 : 0, (s.value / max) * width);
      const last = j === segs.length - 1;
      const r4 = last && w > 8 ? 4 : 0;
      out += `<path d="M${x},${y} h${Math.max(0, w - r4)} ${r4 ? `a${r4},${r4} 0 0 1 ${r4},${r4} v${bh - 2 * r4} a${r4},${r4} 0 0 1 -${r4},${r4}` : `v${bh}`} h-${Math.max(0, w - r4)} z" fill="${s.color}"><title>${esc(r.label + ': ' + (s.tip || unit(s.value)))}</title></path>`;
      x += w + (last ? 0 : 2);
    });
    out += txt(x + 16, y + bh / 2 + 9, r.valueLabel ?? unit(r.value), { size: 26, fill: r.accent ? C.ink : C.sub, weight: r.accent ? 600 : 400 });
    if (r.note) out += txt(x0 + 12, y + bh + 26, r.note, { size: 19, fill: C.muted });
  });
  out += `<line x1="${x0}" y1="${y0 - 14}" x2="${x0}" y2="${y0 + rows.length * (bh + gap) - gap + 14}" stroke="${C.base}" stroke-width="2"/>`;
  return out;
}

const runs = {};
const m = (id) => (runs[id] ??= metrics(executionFlow(id)));
const NOME = { flash: 'Gemini 3.6 Flash (nuvem)', flash35: 'Gemini 3.5 Flash (nuvem)', gemma: 'Gemma 4 26B (modelo aberto)', groq: 'GPT-OSS 120B (Groq)', B: 'Local · todos no 4B', A: 'Local · especialistas 2B' };
const graficos = [];

const defeitos = existsSync(DEF) ? JSON.parse(readFileSync(DEF, 'utf8')) : null;
const CURTO = { D1: 'Datas contraditórias', D2: 'Turma cheia sem regra', D3: 'Corrida pela última vaga', D4: 'Hospedagem compartilhada no pico',
  D5: 'Código numa pasta do Google Drive', D6: 'Senhas guardadas como digitadas', D7: 'Planilha com CPF em link público',
  D8: 'Testar em produção com os alunos', D9: 'Backup "o provedor deve fazer"', D10: 'Correções direto em produção' };
const chave = (r) => (/groq/i.test(r.rotulo) ? 'groq' : /3\.5/.test(r.rotulo) ? 'flash35' : /flash/i.test(r.rotulo) ? 'flash' : /gemma/i.test(r.rotulo) ? 'gemma' : /local-?b|all-?4b/i.test(r.rotulo) ? 'B' : /local-?a|2b/i.test(r.rotulo) ? 'A' : r.rotulo);
const ORDEM = ['flash', 'flash35', 'gemma', 'groq', 'B', 'A'];
const testes = defeitos ? defeitos.runs.filter((r) => !/control/i.test(r.rotulo)).sort((a, b) => ORDEM.indexOf(chave(a)) - ORDEM.indexOf(chave(b))) : [];
const grupos = [...new Set(testes.map(chave))].map((k) => ({ k, runs: testes.filter((r) => chave(r) === k) }));
const media = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const num = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));
if (grupos.length) {
  for (const g of grupos) { g.rel = media(g.runs.map((r) => r.no_relatorio)); g.time = media(g.runs.map((r) => r.no_time)); g.nome = NOME[g.k] || g.k; }
  const topo = grupos.reduce((a, b) => (b.rel > a.rel ? b : a));
  const entrega = grupos.find((g) => g.k === 'A');
  const locais = grupos.filter((g) => g.k === 'A' || g.k === 'B');
  const rows = grupos.map((g) => {
    const vals = g.runs.map((r) => r.no_relatorio);
    const perdidos = g.time - g.rel;
    return { label: g.nome, value: g.rel, accent: g === topo || locais.includes(g),
      valueLabel: g.runs.length > 1 ? `${num(g.rel)} de 10 (média)` : `${num(g.rel)} de 10`,
      note: g.runs.length > 1 ? `${g.runs.length} execuções: ${vals.join(', ')} no relatório · o time achou ${g.runs.map((r) => r.no_time).join(', ')}`
        : perdidos > 0 ? `o time achou ${num(g.time)}; ${num(perdidos)} ${perdidos === 1 ? 'se perdeu' : 'se perderam'} até o relatório` : `o time achou ${num(g.time)}` };
  });
  const curtoTopo = topo.nome.replace(/ \(.*\)$/, '');
  const faixa = locais.length ? [Math.min(...locais.map((g) => g.rel)), Math.max(...locais.map((g) => g.rel))] : null;
  const t1 = faixa && !locais.includes(topo)
    ? `Com o ${curtoTopo}, o relatório achou ${num(topo.rel)} dos 10 defeitos plantados; com os modelos do PC da equipe, ${faixa[0] === faixa[1] ? num(faixa[0]) : num(faixa[0]) + ' a ' + num(faixa[1])}`
    : `O relatório achou até ${num(topo.rel)} dos 10 defeitos plantados`;
  graficos.push({ id: '1-defeitos-encontrados', titulo: t1,
    subtitulo: 'Briefing de uma matrícula de faculdade com 10 problemas colocados de propósito. Defeitos citados no relatório final.',
    corpo: barras({ rows, max: 10, gap: 52 }), fonte: 'Fonte: execuções ' + testes.map((r) => r.execucao).join(', ') + ' (25/11), lidas do banco do n8n · gabarito em docs/briefing-defeitos-plantados.md',
    tabela: [['Configuração', 'Execução', 'No relatório', 'Pelo time', 'Veredito', 'Tempo'], ...testes.map((r) => [NOME[chave(r)] || r.rotulo, '#' + r.execucao, `${r.no_relatorio}/10`, `${r.no_time}/10`, r.veredito, fmtMin(r.segundos)])] });

  const maioria = (g, id, campo) => g.runs.filter((r) => r.defeitos.find((x) => x.id === id)[campo]).length * 2 >= g.runs.length;
  const x0 = 640, colW = 210, y0 = 250, rh = 48;
  let corpo = '';
  grupos.forEach((g, j) => corpo += txt(x0 + j * colW, y0 - 40, g.nome.replace(' (nuvem)', '').replace(' (modelo aberto)', '') + (g.runs.length > 1 ? ` (${g.runs.length}×)` : ''), { size: 20, fill: C.sub, anchor: 'middle' }));
  defeitos.defeitos.forEach((d, i) => {
    const y = y0 + i * rh;
    const achados = grupos.filter((g) => maioria(g, d.id, 'relatorio')).length;
    corpo += txt(ML, y + 8, `${d.id.replace('D', '')}. ${CURTO[d.id]}`, { size: 24, fill: achados ? C.ink : C.lost, weight: achados ? 400 : 600 });
    if (i < defeitos.defeitos.length - 1) corpo += `<line x1="${ML}" y1="${y + rh / 2}" x2="${x0 + (grupos.length - 0.5) * colW}" y2="${y + rh / 2}" stroke="${C.light}" stroke-width="1"/>`;
    grupos.forEach((g, j) => {
      const x = x0 + j * colW, rel = maioria(g, d.id, 'relatorio'), time = maioria(g, d.id, 'time');
      const n = g.runs.filter((r) => r.defeitos.find((z) => z.id === d.id).relatorio).length;
      const tip = esc(`${g.nome} · ${CURTO[d.id]}: no relatório em ${n} de ${g.runs.length} execução(ões)`);
      corpo += rel ? `<circle cx="${x}" cy="${y}" r="13" fill="${C.dot}"><title>${tip}</title></circle>`
        : time ? `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${C.gray}" stroke-width="3"><title>${tip}</title></circle>`
        : `<line x1="${x - 10}" y1="${y}" x2="${x + 10}" y2="${y}" stroke="${C.lost}" stroke-width="3"><title>${tip}</title></line>`;
    });
  });
  const ninguem = defeitos.defeitos.filter((d) => !grupos.some((g) => maioria(g, d.id, 'relatorio')));
  corpo += `<circle cx="${ML + 10}" cy="${y0 + 10 * rh + 4}" r="10" fill="${C.dot}"/>${txt(ML + 30, y0 + 10 * rh + 12, 'no relatório', { size: 19, fill: C.sub })}`
    + `<circle cx="${ML + 200}" cy="${y0 + 10 * rh + 4}" r="9" fill="none" stroke="${C.gray}" stroke-width="3"/>${txt(ML + 220, y0 + 10 * rh + 12, 'só um especialista citou', { size: 19, fill: C.sub })}`
    + `<line x1="${ML + 470}" y1="${y0 + 10 * rh + 4}" x2="${ML + 490}" y2="${y0 + 10 * rh + 4}" stroke="${C.lost}" stroke-width="3"/>${txt(ML + 502, y0 + 10 * rh + 12, 'não achou', { size: 19, fill: C.sub })}`;
  const t2 = ninguem.length ? `${ninguem.map((d, i) => (i ? CURTO[d.id][0].toLowerCase() + CURTO[d.id].slice(1) : CURTO[d.id])).join(' e ')}: ${ninguem.length > 1 ? 'os defeitos que nenhum modelo levou' : 'o defeito que nenhum modelo levou'} ao relatório`
    : 'Defeito por defeito: o que cada modelo levou ao relatório';
  graficos.push({ id: '2-defeito-por-defeito', titulo: t2,
    subtitulo: 'Os 10 defeitos plantados, um por linha; cada coluna é uma configuração. Com mais de uma execução, vale a maioria.', corpo,
    fonte: 'Fonte: as mesmas execuções; cada acerto foi conferido lendo o relatório (docs/defeitos-plantados-revisao.json)',
    tabela: [['Defeito', ...testes.map((r) => `${NOME[chave(r)]} #${r.execucao}`)], ...defeitos.defeitos.map((d) => [CURTO[d.id], ...testes.map((r) => { const x = r.defeitos.find((z) => z.id === d.id); return x.relatorio ? 'relatório' : x.time ? 'só o time' : '-'; })])] });
}

{
  const rows = [
    { id: 74, label: 'Local · especialistas 2B', accent: true },
    { id: 71, label: 'Local · todos no 4B' },
    { id: 97, label: 'Gemma 4 26B (modelo aberto)' },
    { id: 109, label: 'GPT-OSS 120B (Groq)' },
    { id: 75, label: 'Gemini 3.6 Flash (nuvem)' },
  ].map((r) => ({ ...r, value: m(r.id).descartes_codigo }));
  rows.forEach((r) => { r.valueLabel = r.value === 0 ? 'nenhum' : `${r.value} itens`; });
  graficos.push({ id: '3-codigo-compensa', titulo: `Quanto menor o modelo, mais o código trabalha: ${rows[0].value} itens barrados com o 2B`,
    subtitulo: 'Objeções sem motivo, achados copiados e objeções repetidas que o código tirou antes do relatório, por execução.',
    corpo: barras({ rows, max: Math.max(...rows.map((r) => r.value)) || 1 }),
    fonte: 'Fonte: execuções 74, 71, 97, 109 e 75 (briefing da clínica, versão final do workflow), lidas do banco do n8n',
    tabela: [['Configuração', 'Execução', 'Itens barrados pelo código', 'Veredito'], ...rows.map((r) => [r.label, '#' + r.id, String(r.value), m(r.id).veredito])] });
}

{
  const f97 = executionFlow(97), ag97 = f97.passos.filter((p) => p.tipo === 'agente');
  const modelo97 = ag97.reduce((s, p) => s + p.ms, 0) / 1000;
  const modelo109 = executionFlow(109).passos.filter((p) => p.tipo === 'agente').reduce((s, p) => s + p.ms, 0) / 1000;
  const rows = [
    { label: 'Gemini 3.6 Flash (nuvem)', value: m(75).segundos / 60 },
    { label: 'Gemma 4 26B (modelo aberto)', value: m(97).segundos / 60, segments: [
      { value: modelo97 / 60, color: C.accent, tip: `${fmtMin(modelo97)} de modelo` },
      { value: (m(97).segundos - modelo97) / 60, color: C.light, tip: `${fmtMin(m(97).segundos - modelo97)} esperando a API grátis` }],
      valueLabel: `${fmtMin(modelo97)} de modelo + ${fmtMin(m(97).segundos - modelo97)} de fila`, note: 'a API grátis recusou 45 de 60 pedidos; o workflow esperou e tentou de novo', accent: true },
    { label: 'GPT-OSS 120B (Groq)', value: m(109).segundos / 60, segments: [
      { value: modelo109 / 60, color: C.accent, tip: `${fmtMin(modelo109)} de modelo` },
      { value: (m(109).segundos - modelo109) / 60, color: C.light, tip: `${fmtMin(m(109).segundos - modelo109)} esperando o limite por minuto` }],
      valueLabel: `${fmtMin(modelo109)} de modelo + ${fmtMin(m(109).segundos - modelo109)} de espera` },
    { label: 'Local · especialistas 2B', value: m(74).segundos / 60 },
    { label: 'Local · todos no 4B', value: m(71).segundos / 60, accent: true },
  ];
  rows.forEach((r) => { r.valueLabel ??= fmtMin(r.value * 60); });
  graficos.push({ id: '4-onde-vai-o-tempo', titulo: 'O mesmo workflow leva de 2 a 57 minutos: quem decide é o hardware',
    subtitulo: 'Duração de uma auditoria completa, mesmo briefing. No PC da equipe: Ryzen 5 3400G, 8 GB de RAM, sem placa de vídeo.',
    corpo: barras({ rows, max: 60, gap: 48 }), fonte: 'Fonte: execuções 75, 97, 109, 74 e 71, lidas do banco do n8n',
    tabela: [['Configuração', 'Minutos', 'Execução'], ...rows.map((r, i) => [r.label, (r.value).toFixed(1).replace('.', ','), '#' + [75, 97, 109, 74, 71][i]])] });
}

{
  const a = m(70), b = m(74);
  const xA = 520, xB = 1100, yTop = 250, yBot = 760, max = 40;
  const y = (min) => yBot - (min / max) * (yBot - yTop);
  const ya = y(a.segundos / 60), yb = y(b.segundos / 60);
  let corpo = txt(xA, 215, '24/11, 21h57 · execução 70', { size: 22, fill: C.sub, anchor: 'middle' }) + txt(xB, 215, '24/11, 23h45 · execução 74', { size: 22, fill: C.ink, weight: 600, anchor: 'middle' });
  corpo += `<line x1="${xA}" y1="${ya}" x2="${xB}" y2="${yb}" stroke="${C.accent}" stroke-width="4"/>`
    + `<circle cx="${xA}" cy="${ya}" r="10" fill="${C.gray}"><title>execução 70: ${fmtMin(a.segundos)}</title></circle><circle cx="${xB}" cy="${yb}" r="10" fill="${C.accent}"><title>execução 74: ${fmtMin(b.segundos)}</title></circle>`
    + txt(xA - 26, ya + 9, `${fmtMin(a.segundos)} · revisar`, { size: 28, fill: C.sub, anchor: 'end' })
    + txt(xA - 26, ya + 44, `1 rodada de correção · ${a.descartes_codigo} itens barrados`, { size: 20, fill: C.muted, anchor: 'end' })
    + txt(xB + 26, yb + 9, `${fmtMin(b.segundos)} · aprovado de primeira`, { size: 28, fill: C.ink, weight: 600 })
    + txt(xB + 26, yb + 44, `sem correção · ${b.descartes_codigo} itens barrados`, { size: 20, fill: C.muted });
  corpo += txt((xA + xB) / 2, 820, 'Entre as duas: as conferências de código corrigidas naquela noite (ACCEPT, item f e escopo da arbitragem).', { size: 21, fill: C.sub, anchor: 'middle' });
  graficos.push({ id: '5-evolucao', titulo: `Com as correções de 24/11, a mesma auditoria local caiu de ${Math.round(a.segundos / 60)} para ${Math.round(b.segundos / 60)} minutos`,
    subtitulo: 'Mesmos modelos (especialistas 2B, ATLAS e MAX 4B), mesmo briefing, mesmo PC.', corpo,
    fonte: 'Fonte: execuções 70 e 74, lidas do banco do n8n',
    tabela: [['Execução', 'Tempo', 'Veredito', 'Rodadas de correção', 'Itens barrados'], ['#70', fmtMin(a.segundos), a.veredito, String(a.correcoes), String(a.descartes_codigo)], ['#74', fmtMin(b.segundos), b.veredito, String(b.correcoes), String(b.descartes_codigo)]] });
}

if (defeitos && defeitos.runs.some((r) => /control/i.test(r.rotulo))) {
  const ctrl = defeitos.runs.filter((r) => /control/i.test(r.rotulo));
  const rows = [
    { label: 'Briefing da faculdade (com os 10 defeitos)', value: media(grupos.map((g) => g.rel)), accent: true },
    { label: 'Briefing da clínica (sem esses defeitos)', value: media(ctrl.map((r) => r.no_relatorio)) },
  ];
  rows.forEach((r) => { r.valueLabel = `${r.value.toFixed(1).replace('.', ',')} de 10`; });
  graficos.push({ id: '6-controle', titulo: 'O gabarito não premia conselho genérico: na clínica, as mesmas regras quase não acham nada',
    subtitulo: 'Defeitos encontrados no relatório pelas mesmas regras de correção, nos dois briefings (média por configuração).',
    corpo: barras({ rows, max: 10, x0: 700, width: 700, y0: 300, gap: 70 }),
    fonte: `Fonte: faculdade, execuções ${testes.map((r) => r.execucao).join(', ')}; clínica, execuções ${ctrl.map((r) => r.execucao).join(', ')}`,
    tabela: [['Briefing', 'Média no relatório'], ...rows.map((r) => [r.label, r.valueLabel])] });
}

const VERS = join(ROOT, 'v4-conversation', 'runs', 'comparativo-versoes.json');
if (existsSync(VERS)) {
  const vr = JSON.parse(readFileSync(VERS, 'utf8')).runs;
  const ROT = { v1: 'v1 · em fila', v2: 'v2 · + arbitragem', v3: 'v3 · + discussão', v4: 'v4 · a conversa' };
  const painel = (rotulo) => ['v1', 'v2', 'v3', 'v4'].map((v) => vr.find((r) => r.versao === v && r.rotulo === rotulo)).filter(Boolean);
  const pc = painel('pc-2b'), gq = painel('groq');
  const veredito = (r) => (r.veredito === 'APPROVED' ? (r.correcoes ? `aprovado após ${r.correcoes} correção` : 'aprovado') : r.veredito === 'REVISE' ? 'pediu correção' : 'sem a revisão final');
  const linha = (r) => ({ label: ROT[r.versao], value: r.no_relatorio, accent: r.versao === 'v4', valueLabel: `${r.no_relatorio} de 10`,
    note: `o time achou ${r.no_time} · ${veredito(r)}${r.rotulo === 'groq' ? '' : ` · ${fmtMin(r.segundos)}`}` });
  const faixa = (rs) => { const v = rs.map((r) => r.no_relatorio), a = Math.min(...v), b = Math.max(...v); return a === b ? `${a}` : `${a} a ${b}`; };
  const TITULO_VERSOES = () => `Quem muda a nota é o modelo, não a versão: no Groq, as quatro versões acham ${faixa(gq)} de 10; no PC, ${faixa(pc)}`;
  let corpo = '';
  for (const [rs, t, s, x0] of [[pc, 'No PC da equipe', 'especialistas no 2B, ATLAS e MAX no 4B', 330], [gq, 'No Groq', 'GPT-OSS 120B em todos os agentes', 1090]]) {
    if (!rs.length) continue;
    corpo += txt(x0 - 240, 250, t, { size: 28, weight: 600 }) + txt(x0 - 240, 284, s, { size: 21, fill: C.sub });
    corpo += barras({ rows: rs.map(linha), max: 10, x0, y0: 330, width: 330, bh: 50, gap: 62 });
  }
  const todos = [...pc, ...gq];
  graficos.push({ id: '7-versoes', titulo: TITULO_VERSOES(),
    subtitulo: 'Defeitos plantados citados no relatório final, de 10. Mesmo briefing da faculdade e mesmos prompts; só muda a versão do fluxo.', corpo,
    fonte: `Fonte: execuções ${todos.map((r) => r.execucao).join(', ')}, lidas do banco do n8n · uma execução por barra · acertos conferidos lendo o relatório`,
    tabela: [['Versão', 'Modelos', 'Execução', 'No relatório', 'Pelo time', 'Veredito', 'Tempo'],
      ...todos.map((r) => [ROT[r.versao], r.rotulo === 'groq' ? 'GPT-OSS 120B (Groq)' : 'PC · especialistas 2B', '#' + r.execucao, `${r.no_relatorio}/10`, `${r.no_time}/10`, veredito(r), fmtMin(r.segundos)])] });
}

const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
for (const g of graficos) {
  const file = join(OUT, `${g.id}.svg`);
  writeFileSync(file, svg(g.titulo, g.subtitulo, g.corpo, g.fonte));
  if (EDGE) {
    const png = join(OUT, g.id + '.png'), perfil = join(tmpdir(), `codeguardian-edge-${g.id}-${Date.now()}`);
    try { unlinkSync(png); } catch { }
    try {
      execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${perfil}`, `--window-size=${W},${H}`, `--screenshot=${png}`, pathToFileURL(file).href], { stdio: "ignore", timeout: 120000 });
    } catch { }
    for (let i = 0; i < 90 && !existsSync(png); i++) await new Promise((r) => setTimeout(r, 1000));
    if (!existsSync(png)) console.log('PNG not made for', g.id);
    try { rmSync(perfil, { recursive: true, force: true }); } catch { }
  }
}
const pagina = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CodeGuardian · Gráficos</title>
<style>
:root{--bg:#f6f6f3;--card:#fff;--ink:#1f1f1d;--sub:#52514e;--line:#e1e0d9}
body{margin:0;background:var(--bg);color:var(--ink);font-family:'Segoe UI',system-ui,sans-serif;line-height:1.5}
main{max-width:1100px;margin:0 auto;padding:32px 16px 64px}
h1{font-size:28px;margin:0 0 4px} .lead{color:var(--sub);margin:0 0 28px}
figure{margin:0 0 36px;background:var(--card);border-radius:12px;padding:12px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
figure img{width:100%;height:auto;display:block}
details{margin:8px 6px 4px;color:var(--sub);font-size:14px} table{border-collapse:collapse;margin-top:8px;font-size:14px}
td,th{border-bottom:1px solid var(--line);padding:6px 12px;text-align:left;font-variant-numeric:tabular-nums}
ol{color:var(--sub)}
</style></head><body><main>
<h1>CodeGuardian AI · a história em gráficos</h1>
<p class="lead">Leia só os títulos, na ordem: eles contam a história. Cada gráfico tem a tabela com os números logo abaixo.</p>
<ol>${graficos.map((g) => `<li><a href="#${g.id}">${esc(g.titulo)}</a></li>`).join('')}</ol>
${graficos.map((g) => `<figure id="${g.id}"><img src="${g.id}.svg" alt="${esc(g.titulo)}">
<details><summary>Os números deste gráfico</summary><table>${g.tabela.map((l, i) => `<tr>${l.map((c) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></details></figure>`).join('\n')}
</main></body></html>`;
writeFileSync(join(OUT, 'index.html'), pagina);
const artefato = `<title>Gráficos do CodeGuardian</title>
<style>
:root { --bg: #f3f3ef; --card: #ffffff; --ink: #1f1f1d; --sub: #52514e; --line: #deddd6; --accent: #2a78d6; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #161615; --card: #232321; --ink: #f0efec; --sub: #b9b8b0; --line: #34342f; --accent: #5598e7; color-scheme: dark; } }
:root[data-theme="dark"] { --bg: #161615; --card: #232321; --ink: #f0efec; --sub: #b9b8b0; --line: #34342f; --accent: #5598e7; color-scheme: dark; }
body { background: var(--bg); color: var(--ink); font-family: 'Segoe UI', system-ui, -apple-system, Arial, sans-serif; line-height: 1.5; }
main { max-width: 1080px; margin: 0 auto; padding-block: 32px 64px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: grid; gap: 28px; }
h1 { font-size: clamp(22px, 3vw, 30px); margin: 0; text-wrap: balance; }
.lead { color: var(--sub); margin: 4px 0 0; max-width: 65ch; }
ol { margin: 0; padding-left: 1.3em; color: var(--sub); display: grid; gap: 4px; }
ol a { color: var(--ink); text-decoration-color: var(--line); }
ol a:hover, ol a:focus-visible { text-decoration-color: var(--accent); }
figure { margin: 0; background: var(--card); border-radius: 10px; padding: 10px; border: 1px solid var(--line); min-width: 0; }
figure img { width: 100%; height: auto; display: block; border-radius: 6px; background: #ffffff; }
details { margin: 8px 6px 2px; color: var(--sub); font-size: 14px; }
summary { cursor: pointer; }
.tabela { overflow-x: auto; }
table { border-collapse: collapse; margin-top: 8px; font-size: 14px; color: var(--ink); }
td, th { border-bottom: 1px solid var(--line); padding: 6px 12px; text-align: left; font-variant-numeric: tabular-nums; white-space: nowrap; }
th { color: var(--sub); font-weight: 600; }
.fonte { color: var(--sub); font-size: 13px; }
</style>
<main>
<header>
<h1>CodeGuardian AI em gráficos</h1>
<p class="lead">Oito agentes de IA auditam o planejamento de um sistema antes de existir código, e o código do workflow confere o que eles dizem. Leia só os títulos, na ordem: eles contam a história. Cada gráfico tem os números logo abaixo.</p>
</header>
<ol>${graficos.map((g) => `<li><a href="#${g.id}">${esc(g.titulo)}</a></li>`).join('')}</ol>
${graficos.map((g) => `<figure id="${g.id}"><img src="${g.id}.svg" alt="${esc(g.titulo)}" width="1600" height="900">
<details><summary>Os números deste gráfico</summary><div class="tabela"><table>${g.tabela.map((l, i) => `<tr>${l.map((c) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div></details></figure>`).join('\n')}
<p class="fonte">Dados lidos do banco do n8n de cada execução. Os 10 defeitos plantados e o gabarito estão em docs/briefing-defeitos-plantados.md; cada acerto foi conferido lendo o relatório.</p>
</main>
`;
writeFileSync(join(OUT, 'pagina.html'), artefato);
writeFileSync(join(OUT, 'dados.json'), JSON.stringify(graficos.map(({ id, titulo, tabela }) => ({ id, titulo, tabela })), null, 2));
console.log(`${graficos.length} charts in ${OUT}${EDGE ? ' (SVG + PNG)' : ' (SVG only: Edge not found for PNG)'}`);
for (const g of graficos) console.log(' -', g.id, '·', g.titulo);
