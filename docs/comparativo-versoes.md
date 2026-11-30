# Da v1 à v4: o que mudou na qualidade

Resumo: com o mesmo modelo, as quatro versões acham quase o mesmo número de defeitos. Quem muda a nota é o modelo: no Groq, todas acharam 7 ou 8 de 10; no PC da equipe, de 3 a 7. A v4 não acha mais defeitos, mas é a única em que dá para conferir cada passo, e o código dela segura o modelo pequeno, que na v3 se perdeu.

## As quatro versões

| Versão | Quando | Como o time trabalha |
|---|---|---|
| **v1** | 17/11, checkpoint 1 | Fila: o ATLAS planeja, os 6 especialistas dão o parecer um depois do outro, cada um sozinho, e o MAX junta tudo no relatório. O ATLAS revisa o relatório. |
| **v2** | entre os checkpoints | A v1 mais a **arbitragem**: quando os pareceres se contradizem, o ATLAS decide, e ele guarda memória do que já viu. |
| **v3** | rascunho | A v2 mais **uma rodada de discussão**: cada especialista lê os colegas e reescreve os próprios achados. |
| **v4** | 24/11, checkpoint 2, e versão final | **A conversa com regras:** cada agente tem memória própria, mesa redonda com objeções que precisam citar o briefing, réplica de quem foi contestado, o ATLAS só arbitra o que sobra, o código confere o que os agentes dizem e o front-end mostra tudo. |

## Como comparamos

- O mesmo teste para todas: o briefing da faculdade, com 10 defeitos plantados (o gabarito está em [`briefing-defeitos-plantados.md`](briefing-defeitos-plantados.md)).
- Os mesmos prompts: os especialistas e o MAX usam o mesmo prompt de sistema de hoje em todas as versões. O ATLAS da v1 só não tem a parte da arbitragem, que ela não usa, e a v4 acrescenta as instruções das fases novas.
- Dois motores: o PC da equipe (especialistas no Qwen 2B, ATLAS e MAX no Qwen 4B) e o Groq (GPT-OSS 120B em todos os agentes).
- A mesma correção: as palavras-chave de `scripts/defeitos-regras.mjs`, e cada acerto conferido lendo o relatório. As decisões manuais, com o trecho que prova cada uma, estão em [`defeitos-plantados-revisao.json`](defeitos-plantados-revisao.json).

## O resultado

![Defeitos achados por versão, no PC e no Groq](../v4-conversation/graficos/7-versoes.png)

| Versão | PC: no relatório | PC: pelo time | Groq: no relatório | Groq: pelo time |
|---|---|---|---|---|
| v1 (fila) | 5 de 10 | 5 | 8 de 10 | 9 |
| v2 (+ arbitragem) | **7 de 10** | 6 | 7 de 10 | 9 |
| v3 (+ discussão) | 3 de 10 | 4 | 8 de 10 (sem a revisão final) | 8 |
| v4 (conversa) | 5 de 10 | 5 | 8 de 10 | 9 |

"No relatório" é o que chega ao cliente. "Pelo time" é o que algum especialista apontou, mesmo que o relatório não tenha levado.

| Versão | Execuções (PC / Groq) | Chamadas ao modelo (PC / Groq) | Tempo no PC | Veredito no PC |
|---|---|---|---|---|
| v1 | 110 / 117 | 9 / 9 | 14 min | aprovado de primeira |
| v2 | 111 / 118 | 10 / 12 | 15 min | aprovado de primeira |
| v3 | 112 / 119 | 18 / 16 | 33 min | pediu correção |
| v4 | 100 / 108 | 18 / 17 | 27 min | pediu correção |

No Groq, o tempo (4 a 8 min) é quase todo espera pelo limite de pedidos por minuto, então não compara as versões: o modelo levou de 18 a 47 segundos em cada auditoria.

## O que os números dizem

### 1. O modelo pesa mais que a versão

No Groq, as quatro versões ficaram entre 7 e 8. No PC, entre 3 e 7. Uma diferença de 1 ou 2 defeitos pode ser acaso: o Gemma, rodando três vezes a mesma versão, achou 9, 7 e 9.

### 2. O time acha, mas o relatório perde

No Groq, o time apontou 8 ou 9 defeitos em todas as versões, e o relatório levou 7 ou 8. Em todas, o MAX guarda no máximo 5 riscos. As datas contraditórias (D1) não chegaram a nenhum destes oito relatórios.

### 3. A discussão sem regras piorou o modelo pequeno

Na v3 com o 2B, a CLARA leu os colegas e trocou o achado dela de requisitos (o prazo da matrícula tardia) por um do TITO (edição em produção). As senhas apareceram em 3 das 6 notas do relatório, e o ATLAS decidiu manter as senhas guardadas como digitadas, chamando isso de "recurso para o usuário". Resultado: 3 de 10 e 33 minutos. A v4 traz a mesma ideia de conversa, mas com as regras no código: na execução 100, o código barrou 17 itens (cópias, objeções sem citação, repetições) e a nota voltou ao nível da v1. Com o modelo forte, a discussão não atrapalhou (v3: 8 de 10).

### 4. A arbitragem deixa a recomendação dentro do orçamento, mas às vezes mantém um defeito

O briefing diz "orçamento limitado" e lista decisões já tomadas pelo fornecedor. Sem arbitragem, a v1 recomenda o que o livro manda; com arbitragem, o ATLAS adapta. No Groq:

| Versão | Hospedagem para o pico de 4.000 alunos (D4) | Código numa pasta do Google Drive (D5) |
|---|---|---|
| v1 | Mudar para uma hospedagem que escale ou pôr um balanceador com várias instâncias | Adotar Git, com revisão por pull request |
| v2 | Ficar na hospedagem e pôr um balanceador leve (Cloudflare) | Adotar Git, com publicação manual |
| v3 | Ficar na hospedagem e pôr um proxy Nginx e pool de conexões | Adotar Git, com pull request |
| v4 | Subir para o plano compartilhado premium e ligar o opcache do PHP | Manter o Google Drive e revisar à mão antes de salvar |

Na execução 108, o ATLAS da v4 manteve o Google Drive porque era "decisão do fornecedor". O relatório ainda aponta o risco, mas a recomendação conserva o defeito. O mesmo aconteceu no PC: a v2 manteve o teste com os alunos de verdade, e a v3 manteve as senhas como digitadas. Uma melhoria para a próxima versão: a arbitragem não deveria manter um risco HIGH sem uma correção que o elimine.

### 5. A v4 custa mais

Ela faz o dobro de chamadas da v1 (17 ou 18 contra 9). No PC, leva 27 minutos contra 14.

## O que a v4 trouxe

Neste teste, não trouxe mais defeitos encontrados. Trouxe:

- Dá para conferir tudo: a página mostra a entrada e a saída de cada agente, e cada execução vira um arquivo de evidências.
- O código segura o modelo pequeno: a v3, que conversava sem conferência, caiu para 3 de 10; a v4, que conversa com conferência, ficou em 5, como a fila.
- Aguenta o limite da API: a v4 espera e tenta de novo quando a API recusa. Para este teste, a v1, a v2 e a v3 no Groq precisaram de uma espera de 25 segundos antes de cada agente; sem ela, a v1 parou em menos de 2 minutos (execução 113).

## Cuidados

- Uma execução por combinação. Diferenças de 1 ou 2 defeitos podem ser acaso.
- A v3 no Groq não teve a revisão final: o limite diário do Groq acabou antes da última fala do ATLAS (execução 119). O relatório do MAX está completo e foi contado; o veredito não existe.
- As cópias de teste: o briefing da faculdade como padrão em todas; no Groq, também a espera de 25 s antes de cada agente e novas tentativas. Os prompts não mudaram. O script `scripts/preparar-versoes.mjs` gera essas cópias.
- Execuções que não contam: 113 a 116 foram tentativas que pararam no limite por minuto ou foram interrompidas.
- A coluna "Conversa" da tabela de evidências conta só a mesa redonda da v4; por isso a v3 aparece com 0 falas, mesmo tendo uma rodada de discussão.

## O limite diário do Groq

O plano grátis do Groq dá 200 mil tokens por dia e repõe aos poucos, cerca de 139 por minuto. Uma auditoria da v4 gasta perto de 48 mil, então dá para rodar umas 4 por dia com a mesma chave. Os testes desta comparação zeraram a nossa chave na madrugada de 26/11.

## Como repetir

Na pasta do projeto, com o n8n aberto:

```powershell
node scripts/preparar-versoes.mjs
n8n import:workflow --input=v4-conversation/runs/versoes/v1-groq.json
$env:N8N_RUNNERS_BROKER_PORT=5691; n8n execute --id=CodeGuardianAIv1Groq
node scripts/comparar-versoes.mjs <execução>:v1:groq
```

Troque `v1-groq` por `v1`, `v2`, `v3` (PC da equipe, ids `CodeGuardianAIv1Faculdade` e seguintes) ou `v2-groq`, `v3-groq`. O `comparar-versoes.mjs` conta os defeitos, usa as decisões manuais e grava `v4-conversation/runs/comparativo-versoes.json`, que o gráfico lê.

A entrada e a saída de cada agente nessas execuções estão em [`v4-conversation/runs/`](../v4-conversation/runs/): os arquivos das execuções 100, 108, 110 a 112 e 117 a 119, e a `tabela-versoes.md`.
