# Arquitetura do CodeGuardian AI

Como o CodeGuardian AI funciona por dentro: as peças, o fluxo entre os agentes, a memória, o que o código confere, os modelos que testamos e os resultados.

## 1. As peças

| Peça | O que faz |
|---|---|
| **n8n** | Orquestra tudo: chama cada agente na ordem certa, guarda a memória de cada um e roda as conferências em código. |
| **Modelos de IA** | No PC da equipe, pelo LM Studio, sem internet (`qwen3.5-2b` e `qwen3-4b-2507`). Ou na nuvem, pela API do Google (`gemma-4-26b-a4b-it` ou `gemini-3.6-flash`) ou do Groq (`openai/gpt-oss-120b`). |
| **Front-end** | Uma página (http://localhost:8787) onde se cola o briefing e se vê cada agente trabalhando: o que recebeu e o que respondeu. |

```
Página ──briefing──► n8n (workflow) ──► modelos (LM Studio, API do Google ou do Groq)
   ▲                      │
   └── lê o banco do n8n ◄┘  (entrada e saída de cada agente)
```

## 2. O fluxo, em 6 fases

```
ATLAS planeja → 6 pareceres → mesa redonda → réplicas → ATLAS arbitra → MAX escreve ⇄ ATLAS revisa
```

| Fase | O que acontece |
|---|---|
| 1. Plano | O ATLAS lê o briefing e escreve perguntas para cada especialista. |
| 2. Pareceres | Cada especialista (CLARA, TITO, BETO, VERA, TESSA, DUDA) audita a sua área sozinho. |
| 3. Mesa redonda | Um de cada vez, cada especialista lê os achados dos colegas e o que já foi dito na mesa. Concorda ou discorda (citando o briefing) e fecha os seus achados. |
| 4. Réplicas | Só quem recebeu uma objeção responde: ACCEPT (aceita e muda o achado) ou DEFEND (mantém, com motivo). |
| 5. Arbitragem | Só os conflitos que sobraram vão para o ATLAS. Sem conflito, a fase é pulada. |
| 6. Relatório e revisão | O MAX escreve o relatório e o ATLAS revisa. No máximo 1 rodada de correção. |

No n8n, o workflow fica em faixas: uma linha por agente (o ATLAS em cima, os 6 especialistas, o MAX embaixo) e uma coluna por fase.

## 3. Memória

- Cada agente tem a própria memória. Na mesa redonda, o especialista lembra do briefing e do próprio parecer sem receber tudo de novo. O ATLAS lembra do plano na arbitragem; o MAX lembra do relatório na correção.
- O que foi dito na mesa não é memória: é um texto montado pelo código, só com as falas que passaram nas conferências. Se todos dividissem uma memória, cada agente veria as falas dos outros como se fossem suas.
- Por que um nó de memória por agente: no n8n 2.43, um nó de agente lê a memória e o modelo só do primeiro item. Um nó único para os 6 especialistas dividiria uma memória só.
- O preço: o histórico é lido de novo a cada fala. Uma fala na mesa redonda lê de 2.500 a 3.500 tokens.

## 4. O que o código confere

Os agentes podem errar: inventar fatos, copiar o colega, discordar sem motivo. Depois de cada fala, o código confere regras simples. Ele não escreve o conteúdo; só barra o que quebra uma regra.

| Regra | Por que existe |
|---|---|
| Para discordar, o agente precisa citar o briefing. Objeção sem prova cai. | Na primeira conversa entre os agentes, a maioria das objeções vinha sem motivo. |
| Achado copiado de outro colega cai, e objeção repetida também. | Quatro agentes copiaram o mesmo achado da VERA sobre o login. |
| Achado grave (HIGH) que o agente esqueceu volta. | A VERA deixou cair o próprio achado sobre o login, e o relatório perdeu o principal risco. |
| Um ACCEPT só conta se falar da objeção recebida. | O TITO "aceitou" uma objeção sobre multi-região falando de login. |
| Com orçamento limitado, recomendação cara vira conflito para o ATLAS, e um relatório que ainda tiver uma é reprovado. | "Migrar para nuvem multi-região" chegou ao relatório de um cliente sem orçamento. |
| Número de artigo de lei que não está no briefing é apagado. | Um modelo pequeno inventou "LGPD Artigo 14". |
| O ATLAS só decide os conflitos que recebeu. | Ele decidiu sozinho que login só com CPF cumpria a LGPD, e o relatório copiou. |
| Área com risco grave precisa de nota 5 ou menos. | A nota mede a qualidade do planejamento; com risco grave, ela não pode ser alta. |

**O fluxo sempre termina** (o "problema do Mussum"): uma mesa redonda, no máximo uma réplica por agente e no máximo 1 rodada de correção. Nenhum agente decide continuar falando.

## 5. Modelos usados

| Modelo | Onde roda | Uma auditoria leva |
|---|---|---|
| `qwen3.5-2b` (especialistas) e `qwen3-4b-2507` (ATLAS e MAX) | PC da equipe (8 GB de RAM) | 19 a 27 min |
| `qwen3-4b-2507` para os 8 agentes | PC da equipe | 57 a 74 min |
| `gemini-3.6-flash` | API do Google, de graça | 3 a 5 min |
| `gemma-4-26b-a4b-it` (Gemma 4, modelo aberto) | API do Google, de graça. Também roda num PC com 32 GB de RAM | 2 a 6 min; quando a API grátis está cheia, passa de 20 |
| `openai/gpt-oss-120b` (GPT-OSS, modelo aberto) | API do Groq | cerca de 5 min: cada chamada leva 1 a 2 s, o resto é espera do limite por minuto |

- Por que os agentes trabalham em inglês: nos testes, o inglês gastou cerca de 20% menos tokens e os modelos seguiram melhor o formato pedido.
- Onde vai o tempo no PC: no modelo de 4B. O PC tem 8 GB de RAM (5,9 GB utilizáveis) e ficava com 0,2 a 0,7 GB livres com o navegador e o n8n abertos. Feche os outros programas durante uma auditoria local.
- Os ajustes para cada modelo: o Gemma "pensa em voz alta" antes de responder; o código ignora esse raciocínio e a página mostra ele separado. A API grátis recusa muitas chamadas, então no workflow da nuvem cada agente espera e tenta de novo, até 30 vezes.

## 6. Resultados

**Teste dos 10 defeitos plantados:** escondemos 10 problemas no briefing de um sistema de matrícula de faculdade.

| Modelos | No relatório | Achados pelo time | Veredito |
|---|---|---|---|
| Gemma 4 26B (3 execuções) | **9, 7 e 9 de 10** (média 8,3) | 10, 8 e 9 | aprovado nas 3 |
| GPT-OSS 120B, no Groq | **8 de 10** | 9 | aprovado |
| PC da equipe, todos no 4B | **6 de 10** | 8 | pediu correção |
| PC da equipe, especialistas no 2B | **5 de 10** | 5 | pediu correção |
| Controle: as mesmas regras no briefing da clínica, sem esses defeitos | 0 a 1 de 10 | | |

**Briefing da clínica, versão final:**

| Modelos | Tempo | Itens barrados pelo código | Veredito |
|---|---|---|---|
| Gemini 3.6 Flash | 4,8 min | 0 | aprovado de primeira |
| Gemma 4 26B | 21 min (2 de modelo, o resto foi a fila da API grátis) | 0 | aprovado de primeira |
| GPT-OSS 120B, no Groq | 4,8 min (26 s de modelo, o resto foi espera do limite por minuto) | 0 | aprovado depois de 1 correção |
| PC, especialistas no 2B | 19 min | 15 | aprovado de primeira |
| PC, todos no 4B | 57 min | 6 | aprovado de primeira |

### O que aprendemos

- A arquitetura não depende do fornecedor. O mesmo workflow rodou no LM Studio, no Google e no Groq, trocando só a credencial e o modelo. Os dois modelos abertos na nuvem acharam, em média, 8 de 10 ou mais.
- Quanto menor o modelo, mais o código trabalha. Com o 2B, o código barrou 15 a 17 itens por auditoria; com o Gemma, de 0 a 2.
- Com modelo forte, o time concorda e acrescenta. Com modelo pequeno, discorda sem motivo e copia o colega.
- O código não faz o modelo enxergar o que ele não enxerga. O 2B não achou a corrida pela última vaga, a planilha pública nem o problema do backup.
- Defeitos de requisitos se perdem no caminho até o relatório. A CLARA achou a turma cheia sem regra nas 3 execuções do Gemma, mas o relatório só levou uma vez: o MAX guarda no máximo 5 riscos e prefere os técnicos.
- Da v1 à v4, com o mesmo modelo, a nota quase não muda. No Groq, as quatro versões acharam 7 ou 8 de 10; no PC, de 3 a 7. A v4 não acha mais defeitos, mas mostra cada passo, e o código dela segura o modelo pequeno, que na v3 caiu para 3. Detalhes em `docs/comparativo-versoes.md`.

## 7. Linha do tempo

| Quando | Versão | O que mudou |
|---|---|---|
| 17/11 | v1 | 8 agentes em fila, cada um sozinho; o MAX só juntava os resultados. |
| entre os checkpoints | v2 | O ATLAS passa a arbitrar quando os pareceres se contradizem e guarda memória do que já viu. |
| entre os checkpoints | v3, rascunho | Uma rodada de discussão. Mostrou que os agentes copiam, discordam sem motivo e espalham fatos inventados. |
| 24/11 | v4 | Memória por agente, mesa redonda, réplica, ATLAS só arbitra o que sobra, conferências em código e o front-end. |
| 24/11, noite | v4 + correções | Validado no Gemini, que achou um falso positivo no nosso código. A mesma auditoria local caiu de 36 para 19 minutos. |
| 25/11 | versão final | Gemma 4, novas tentativas quando a API recusa e o teste dos 10 defeitos plantados. |
| 26/11 | + Groq | Um terceiro motor, o Groq, com o GPT-OSS 120B: 8 de 10 no teste, em 5 minutos. |
| 26/11 | comparativo | A v1, a v2 e a v3 rodaram o mesmo teste, no PC e no Groq: com o mesmo modelo, as quatro versões acham quase o mesmo. |

Cuidado: não chame a URL do chat do n8n para "testar". Qualquer chamada começa uma auditoria inteira. Em 24/11 a verificação de saúde da página fazia isso e acabou abrindo 10 auditorias ao mesmo tempo.

## 8. Limitações e próximos passos

- Poucas repetições: no teste dos defeitos, as configurações do PC rodaram uma vez cada. O Gemma variou de 7 a 9 entre três execuções.
- O Gemini Flash não completou o teste dos defeitos: no plano grátis, a API passou a recusar os pedidos depois de 0 a 12 falas, em cinco tentativas, com chaves de mais de uma conta. Uma auditoria precisa de cerca de 15.
- A arbitragem às vezes mantém um defeito: para caber no orçamento, o ATLAS respeita as decisões já tomadas pelo fornecedor. Na execução 108 ele manteve o código no Google Drive; na v2 e na v3, o teste com os alunos e as senhas como digitadas.
- O limite diário do Groq: o plano grátis dá 200 mil tokens por dia e repõe cerca de 139 por minuto; uma auditoria gasta perto de 48 mil.
- Próximas melhorias: obrigar o relatório a ter pelo menos um risco por área, para os defeitos de requisitos não se perderem; e não deixar a arbitragem manter um risco HIGH sem uma correção que o elimine.
- O front-end lê o banco do n8n direto: precisa rodar no mesmo PC que o n8n, e uma atualização do n8n pode mudar esse banco.
- Modelo por agente: cada agente já tem o próprio nó de modelo, então cada um pode usar um modelo diferente.
