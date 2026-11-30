const FASE = { input: 'Entrada', plan: '1 · Plano', review: '2 · Pareceres (cada um sozinho)', table: '3 · Mesa redonda', reply: '4 · Réplicas',
  arb: '5 · Arbitragem', report: '6 · Relatório', check: '6 · Revisão do relatório', end: 'Fim' };
const seg = (ms) => `${Math.round((ms || 0) / 1000)} s`;
const fence = (t) => '```text\n' + String(t ?? '').replace(/```/g, "'''") + '\n```';
const PAPEL = { ATLAS: 'ATLAS', MAX: 'MAX', specialists: 'Especialistas' };

export function metrics(f) {
  const ag = f.passos.filter((p) => p.tipo === 'agente');
  const fim = f.passos.find((p) => p.tipo === 'fim');
  const inicio = new Date(String(f.startedAt).replace(' ', 'T') + 'Z');
  const fimT = f.stoppedAt ? new Date(String(f.stoppedAt).replace(' ', 'T') + 'Z') : null;
  const sum = (k) => ag.reduce((n, p) => n + (p.tokens?.[k] || 0), 0);
  const porPapel = {};
  for (const p of ag) {
    const papel = p.agente === 'ATLAS' || p.agente === 'MAX' ? p.agente : 'specialists';
    porPapel[papel] = porPapel[papel] || { modelo: p.modelo, chamadas: 0, s: 0 };
    porPapel[papel].chamadas++; porPapel[papel].s += (p.ms || 0) / 1000;
    if (p.modelo && !String(porPapel[papel].modelo).includes(p.modelo)) porPapel[papel].modelo += ', ' + p.modelo;
  }
  const mesa = f.passos.find((p) => p.tipo === 'codigo' && p.fase === 'table')?.texto || '';
  const conversa = f.passos.find((p) => p.tipo === 'codigo' && p.fase === 'reply')?.texto || '';
  return {
    execucao: f.id, inicio: inicio.toISOString(), segundos: fimT ? Math.round((fimT - inicio) / 1000) : null,
    veredito: fim?.veredito || null, correcoes: fim?.rodadas ?? null,
    chamadas: ag.length, tokens_entrada: sum('entrada'), tokens_saida: sum('saida'), papeis: porPapel,
    replicas: ag.filter((p) => p.fase === 'reply').length,
    arbitragem: ag.some((p) => p.fase === 'arb'),
    aceitas: (conversa.match(/ accepted /g) || []).length,
    conflitos: (conversa.match(/^- .* objected to /gm) || []).length,
    descartes_codigo: [mesa, conversa].join('\n').split('\n').filter((l) => /Dropped by the code check/.test(l))
      .reduce((n, l) => n + Number((l.match(/:\s*(\d+)\s+(objection|final finding|decision)/) || [, 1])[1]), 0),
    falas_no_canal: (mesa.split('Must reply')[0].match(/^- \w+: /gm) || []).length,
  };
}

export function evidenceMarkdown(f) {
  const m = metrics(f);
  const entrada = f.passos.find((p) => p.tipo === 'entrada') || {};
  const out = [];
  out.push(`# CodeGuardian AI · evidências da execução ${f.id}`, '');
  out.push('A **entrada real** de cada agente (instruções do sistema, o que veio da memória dele e a mensagem do passo) e a **saída real**, lidas do banco do n8n, sem nenhuma edição.', '',
    'Os agentes trabalham em inglês, então as entradas e as saídas estão em inglês. Os registros do workflow também são gerados pelo código em inglês.', '');
  out.push('| | |', '|---|---|',
    `| Workflow | \`${f.workflowId}\` |`, `| Situação | ${f.status} |`, `| Início (UTC) | ${f.startedAt} |`,
    `| Duração | ${m.segundos != null ? Math.round(m.segundos / 60) + ' min (' + m.segundos + ' s)' : 'em andamento'} |`,
    `| Veredito | ${m.veredito || '-'} (rodadas de correção: ${m.correcoes ?? '-'}) |`,
    `| Chamadas ao modelo | ${m.chamadas} (${m.tokens_entrada} tokens de entrada, ${m.tokens_saida} de saída) |`,
    ...Object.entries(m.papeis).map(([k, v]) => `| ${PAPEL[k] || k} | \`${v.modelo}\` · ${v.chamadas} chamadas · ${Math.round(v.s)} s |`), '');
  if (entrada.briefing) out.push('## Briefing', '', fence(entrada.briefing), '');
  out.push('## Instruções do sistema (uma por agente, iguais em todos os passos dele)', '');
  for (const [a, t] of Object.entries(f.sistemas)) out.push(`<details><summary>${a}</summary>`, '', fence(t), '', '</details>', '');
  let fase = '';
  for (const p of f.passos) {
    if (p.fase !== fase && FASE[p.fase]) { fase = p.fase; out.push(`## ${FASE[p.fase]}`, ''); }
    if (p.tipo === 'agente') {
      out.push(`### ${p.agente} · ${FASE[p.fase]}${p.rodada != null ? ' (rodada ' + p.rodada + ')' : ''}`, '',
        `\`${p.modelo || '?'}\` · ${seg(p.ms)} · ${p.tokens?.entrada ?? '?'} tokens de entrada → ${p.tokens?.saida ?? '?'} de saída · nó \`${p.no}\`${p.tentativas > 1 ? ` · respondeu na ${p.tentativas}ª tentativa (a API estava ocupada: ${p.erro_api || 'sem resposta'})` : ''}`, '');
      if (p.memoria?.length) {
        out.push(`**Entrada · da memória do ${p.agente}** (${p.memoria.length} mensagens anteriores):`, '');
        for (const mm of p.memoria) out.push(`<details><summary>${mm.role === 'AI' ? p.agente + ' tinha respondido' : 'tinha recebido'}</summary>`, '', fence(mm.text), '', '</details>', '');
      }
      out.push('**Entrada · mensagem deste passo:**', '', fence(p.mensagem), '');
      if (p.pensamento) out.push(`<details><summary>Raciocínio do ${p.agente} antes de responder (enviado pelo modelo, o workflow não lê)</summary>`, '', fence(p.pensamento), '', '</details>', '');
      out.push('**Saída:**', '', fence(p.saida ?? p.erro), '');
    } else if (p.tipo === 'codigo') {
      out.push(`### Workflow (código) · ${p.titulo}`, '', fence(p.texto), '');
    } else if (p.tipo === 'decisao') {
      out.push(`- SE \`${p.pergunta}\` → **${p.resposta ? 'sim' : 'não'}**`, '');
    } else if (p.tipo === 'fim') {
      out.push(`**Veredito final: ${p.veredito}** · ${p.rodadas} rodada(s) de correção · ${p.duracao_s} s`, '');
    }
  }
  return out.join('\n');
}
