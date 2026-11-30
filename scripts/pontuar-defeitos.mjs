import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executionFlow } from '../frontend/n8n-db.mjs';
import { metrics } from '../frontend/evidence.mjs';
import { D, acha, NOME_PT, AREA_PT } from './defeitos-regras.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REVISAO = join(ROOT, 'docs', 'defeitos-plantados-revisao.json');
const OUT = join(ROOT, 'v4-conversation', 'runs');

const linhas = (t) => String(t || '').replace(/[‐-―−]/g, '-').replace(/[   ]/g, ' ').split('\n').map((l) => l.trim()).filter(Boolean);
const revisao = existsSync(REVISAO) ? JSON.parse(readFileSync(REVISAO, 'utf8')) : {};

const pedidos = process.argv.slice(2).map((a) => { const [id, ...r] = a.split(':'); return { id, rotulo: r.join(':') || 'run' }; });
if (!pedidos.length) { console.log('Usage: node scripts/pontuar-defeitos.mjs <execution>:<label> ...'); process.exit(1); }

const runs = [];
for (const { id, rotulo } of pedidos) {
  const f = executionFlow(Number(id));
  if (!f) { console.log(`Execution ${id}: not found`); continue; }
  const ag = f.passos.filter((p) => p.tipo === 'agente');
  const maxs = ag.filter((p) => p.agente === 'MAX');
  const relatorio = String(maxs.length ? maxs[maxs.length - 1].saida : '').split(/##\s*Questions for the client/i)[0];
  const time = ag.filter((p) => !['ATLAS', 'MAX'].includes(p.agente) && ['review', 'table'].includes(p.fase))
    .flatMap((p) => linhas(p.saida).filter((l) => /^[-*]\s*(\*\*)?\[(HIGH|MEDIUM|LOW)\]/i.test(l)).map((l) => `${p.agente}: ${l}`));
  const m = metrics(f);
  const res = D.map((d) => {
    const r = acha(d, linhas(relatorio)), t = acha(d, time);
    const rev = revisao[id]?.[d.id] || {};
    return { id: d.id, dim: d.dim, nome: d.nome,
      relatorio: rev.relatorio ?? !!r, time: rev.time ?? !!t,
      trecho_relatorio: rev.trecho_relatorio || r, trecho_time: rev.trecho_time || t,
      revisado: !!revisao[id]?.[d.id], nota: rev.nota || null };
  });
  runs.push({ execucao: id, rotulo, modelos: m.papeis, segundos: m.segundos, veredito: m.veredito, chamadas: m.chamadas,
    descartes_codigo: m.descartes_codigo, no_relatorio: res.filter((x) => x.relatorio).length, no_time: res.filter((x) => x.time).length, defeitos: res });
  console.log(`#${id} ${rotulo}: report ${runs.at(-1).no_relatorio}/10 · team ${runs.at(-1).no_time}/10 · ${m.veredito} · ${Math.round(m.segundos / 60)} min`);
  for (const x of res) console.log(`  ${x.id} report ${x.relatorio ? 'YES' : 'no '} team ${x.time ? 'YES' : 'no '}${x.revisado ? ' (reviewed)' : ''} · ${String(x.trecho_relatorio || x.trecho_time || '').slice(0, 150)}`);
}

writeFileSync(join(OUT, 'defeitos-plantados-resultado.json'), JSON.stringify({ gerado: new Date().toISOString(), defeitos: D.map(({ id, dim, nome }) => ({ id, dim, nome })), runs }, null, 2));
const curto = (m) => String(m || '?').replace(/^.*\//, '');
const modelos = (r) => {
  const a = curto(r.modelos.ATLAS?.modelo), e = curto(r.modelos.specialists?.modelo), m = curto(r.modelos.MAX?.modelo);
  const onde = /gpt-oss/.test(e) ? ' (Groq)' : /^gemma|^gemini/.test(e) ? ' (Google)' : ' (PC da equipe)';
  return (a === e && e === m ? `todos: \`${e}\`` : `especialistas: \`${e}\` · ATLAS e MAX: \`${a}\``) + onde;
};
const ehControle = (r) => /control/i.test(r.rotulo);
const testes = runs.filter((r) => !ehControle(r)), controles = runs.filter(ehControle);
const celula = (x) => (x.relatorio ? 'relatório' : x.time ? 'só o time' : '–');
const md = [
  '# Teste dos 10 defeitos plantados · resultado', '',
  'Escondemos 10 problemas no briefing de um sistema de matrícula de faculdade (o MatriculaJa). Os agentes recebem só o briefing; o gabarito nunca entra no workflow. O briefing e o gabarito estão em `briefing-e-gabarito.md`.', '',
  '- **No relatório:** o relatório final do MAX cita o defeito como risco ou como ação (pergunta ao cliente não conta).',
  '- **Pelo time:** pelo menos um especialista citou o defeito num achado.',
  '- Cada acerto foi conferido lendo o relatório. As decisões de leitura, com a frase que prova cada uma, estão em `revisao-manual.json`.', '',
  '## Resultado', '',
  '| Execução | Modelos | No relatório | Pelo time | Veredito | Tempo |',
  '|---|---|---|---|---|---|',
  ...testes.map((r) => `| #${r.execucao} | ${modelos(r)} | **${r.no_relatorio} de 10** | ${r.no_time} de 10 | ${r.veredito} | ${Math.round(r.segundos / 60)} min |`),
  '',
  ...(controles.length ? ['## O controle', '', `As mesmas regras no briefing da clínica, que não tem esses defeitos, acham ${controles.map((r) => r.no_relatorio).join(', ')} de 10 (execuções ${controles.map((r) => '#' + r.execucao).join(', ')}). Ou seja: as regras não contam conselho genérico como acerto; elas exigem o fato plantado.`, ''] : []),
  '## Defeito por defeito', '',
  '| Defeito | Área | ' + testes.map((r) => `#${r.execucao}`).join(' | ') + ' |',
  '|---|---|' + testes.map(() => '---|').join(''),
  ...D.map((d) => `| ${d.id} · ${NOME_PT[d.id]} | ${AREA_PT[d.dim] || d.dim} | ` + testes.map((r) => celula(r.defeitos.find((y) => y.id === d.id))).join(' | ') + ' |'),
  '', '"relatório" = chegou ao relatório · "só o time" = um especialista achou, mas o relatório não levou · "–" = ninguém achou.', '',
  '## As frases que provam cada acerto', '',
  'Os trechos estão em inglês porque os agentes escrevem em inglês.', '',
  ...testes.flatMap((r) => [`<details><summary>#${r.execucao} · ${r.no_relatorio} de 10 no relatório</summary>`, '',
    ...r.defeitos.map((x) => `- **${x.id}** ${x.relatorio ? 'relatório: "' + String(x.trecho_relatorio).slice(0, 220) + '"' : 'não está no relatório'}${!x.relatorio && x.time ? ` · time: "${String(x.trecho_time).slice(0, 220)}"` : ''}${x.nota ? ` · _${x.nota}_` : ''}`),
    '', '</details>', '']),
];
writeFileSync(join(OUT, 'defeitos-plantados-resultado.md'), md.join('\n') + '\n');
console.log('Written:', join(OUT, 'defeitos-plantados-resultado.md'));
