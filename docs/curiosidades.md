# Curiosidades

As 4 perguntas do enunciado, respondidas com execuções reais. Os agentes trabalham em inglês, então as falas aparecem em inglês, com o sentido em português logo depois. A entrada e a saída completas de cada execução citada estão nos arquivos de evidências (`v4-conversation/runs/`; na entrega, `5-sistema/evidencias/`).

As execuções mais citadas:
- 99: briefing da faculdade com 10 defeitos plantados, Gemma 4. Achou 9 de 10 e foi aprovada de primeira, em 2,4 min.
- 108: o mesmo briefing, GPT-OSS 120B no Groq. Achou 8 de 10, e é a única com conflito que chegou ao ATLAS.

## 1. Como o papel e a personalidade de cada agente influenciaram as decisões finais?

### ATLAS (orquestrador)

Personalidade: calmo, imparcial, foco no cliente.

O plano dele dirige o time. Na execução 99, ele perguntou: *"How will the system handle race conditions when multiple students attempt to claim the last seat simultaneously?"* (como o sistema trata dois alunos disputando a última vaga). Quatro dos seis especialistas apontaram essa corrida, e o relatório levou. Na 108, o plano assumiu que as decisões do fornecedor eram fixas: *"Assumes the vendor's decisions (shared hosting, 2 devs, no QA, direct file edits) are fixed for this audit"*. Por causa dessa frase, o BETO e a VERA contestaram o Git, e a arbitragem manteve o Google Drive.

### CLARA (requisitos)

Personalidade: meticulosa, questionadora.

Foi a única que pegou as datas contraditórias: *"Contradictory enrollment dates ('closes on January 20' vs 'late enrollment is accepted until classes start' on Jan 15)"* (a matrícula fecha em 20/01, mas a tardia vai até as aulas, que começam em 15/01). Na execução 99, isso virou a nota de Requisitos: *"Critical contradictions in dates"*. Em 12 execuções do teste, foi o único relatório que levou esse defeito. As lacunas que ela levanta viram as perguntas ao cliente no fim do relatório.

### TITO (arquitetura)

Personalidade: pragmático, cético com modismos, escala proporcional.

Pediu o tamanho certo, sem exagero: *"Upgrade to a VPS or dedicated instance with resources proportional to the expected load"* (trocar por um servidor do tamanho da carga, execução 99). Quando a recomendação dele passou do orçamento, o código transformou em conflito ("limited budget") e o ATLAS decidiu (execução 108).

### BETO (boas práticas)

Personalidade: mentor, defensor de Git e código limpo.

Na execução 99 ele fez o que a persona manda: *"Implement Git with a branching strategy to prevent code loss and overwriting"* (adotar Git) e um padrão de código (PSR). Na 108, o mesmo BETO contestou o Git da DUDA, citando a decisão "fixa" do plano do ATLAS. Ou seja, a persona perdeu para o plano do orquestrador.

### VERA (segurança)

Personalidade: pensa como atacante, sem alarmismo.

Na execução 99, marcou como HIGH só o que tem impacto direto:
- senhas guardadas como digitadas ("use Argon2 ou bcrypt");
- a planilha com CPF num link público;
- a corrida pela vaga, que ela leu como risco de integridade.

Os dados na hospedagem compartilhada ficaram em MEDIUM. A nota de Segurança do relatório foi 1 de 10.

### TESSA (testes)

Personalidade: curiosa, adora casos de borda, cobre os riscos dos colegas.

Na execução 99, testou o limite da data: *"test the system behavior on January 14 (allowed) and January 15 (blocked)"* (testar o dia 14, quando pode, e o dia 15, quando não pode mais). E transformou o risco do TITO em teste: *"stress tests specifically targeting the race condition where multiple students grab the last seat"*. O relatório pediu teste de carga e de concorrência antes de 10/01.

### DUDA (DevOps)

Personalidade: prática, automatiza, recuperação rápida.

Na execução 99, não aceitou o "a hospedagem deve fazer o backup": *"Automate daily database exports to an external storage provider and perform a monthly restore test"* (backup diário próprio e teste de restauração por mês). O relatório levou quase igual. Na mesa redonda, ela somou a visão dela ao TITO: *"my dimension ensures we have the observability (monitoring/alerts)"*.

### MAX (relatório)

Personalidade: analítico, executivo, prioriza.

Na execução 99, ele resumiu tudo em notas de 1 a 3, cada uma com uma frase, e numa matriz com 5 riscos HIGH: *"Testing with real students during peak load is a catastrophic failure of quality planning"*. A prioridade tem um preço: com no máximo 5 riscos, os de requisitos ficam de fora. A CLARA achou a turma cheia sem regra nas 3 execuções do Gemma, e o relatório levou só uma vez.

## 2. Houve conflitos entre os agentes? Como o orquestrador poderia resolvê-los?

Houve, e de quatro tipos:

| O que aconteceu | Execução | Como terminou |
|---|---|---|
| **Resolvido entre eles.** A DUDA contestou o TITO ("separar o servidor do banco") citando o briefing: o VPS único já estava decidido e o orçamento é limitado. | 69 (Gemini, clínica) | O TITO aceitou e mudou o achado. O ATLAS nem precisou arbitrar. |
| **Resolvido pelo ATLAS, mas mal.** O BETO contestou o Git da DUDA ("o Google Drive é decisão do fornecedor"), e a DUDA se defendeu. O código também contestou o TITO: ele pedia VPS ou nuvem, e o orçamento é limitado. | 108 (Groq, faculdade) | O ATLAS decidiu manter o Google Drive com revisão manual e trocar para o plano compartilhado premium. Cabe no orçamento, mas mantém um defeito grave. |
| **Uma decisão que ninguém pediu.** O ATLAS decidiu *"patient login uses CPF + DOB only; no additional authentication; meets LGPD"* (login só com CPF e data de nascimento), o que tira uma proteção. | 70 (PC, clínica) | O MAX copiou para o relatório e a revisão do ATLAS reprovou. Hoje o código só guarda decisões sobre os conflitos enviados. |
| **Um fato inventado que se espalhou.** A VERA escreveu "LGPD Article 14", que nem está no briefing (esse artigo trata de dados de crianças). A discussão copiou para mais 3 agentes e para uma decisão da arbitragem. | v3, 17/11 | Hoje o código barra qualquer número de artigo de lei que não esteja no briefing. |

### O que o orquestrador já faz
- Uma objeção só vale se citar o briefing.
- Quem foi contestado responde: aceita ou defende.
- Só o que sobra vai para o ATLAS.
- Decisões sobre o que ninguém perguntou são descartadas.
- Uma recomendação cara vira conflito antes do relatório.

### O que ainda falta
- O plano do ATLAS não deveria congelar as decisões do fornecedor quando elas são o próprio risco.
- A arbitragem não pode manter um risco HIGH sem uma correção que o elimine.

O caso da execução 108 mostra os dois problemas juntos.

## 3. Quais seriam os riscos se cada agente estivesse mal configurado?

Todos os casos abaixo aconteceram nos nossos testes.

| Configuração ruim | O que aconteceu de verdade | Onde |
|---|---|---|
| O ATLAS trata as decisões do cliente como fixas | O time deixou de pedir Git, e o relatório recomendou manter o Google Drive | execução 108 |
| O ATLAS arbitra sem limite de assunto | Decidiu um login só com CPF e data de nascimento | execução 70 |
| Discussão sem regras no código | Cópias entre agentes; o ATLAS decidiu manter as senhas como digitadas; 3 de 10 defeitos e 33 min | execução 112 (v3) |
| Modelo pequeno sem exigir citação na objeção | De 15 a 17 objeções sem motivo, cópias e repetições por auditoria; o código barrou | execuções 74 e 100 |
| Sem conferir artigos de lei | "LGPD Art. 18" inventado na arbitragem; "LGPD Article 14" espalhado | exec. 17 e v3 |
| O MAX sem a escala da nota explícita | Inverteu a escala: nota alta para área ruim | exec. 14 |
| Um exemplo de achado no prompt | A TESSA e a DUDA copiaram o exemplo em vez de auditar | exec. 14 e 16 |
| O MAX limitado a 5 riscos | Os defeitos de requisitos se perdem no caminho até o relatório | execuções 99, 103 e 104 |
| Sem parada determinística | Loop sem fim, como o "Mussum x Zacarias" da aula; aqui um contador no workflow limita a 1 correção | todas |
| Chamar o webhook do chat para "testar" | Começou 10 auditorias ao mesmo tempo | 24/11 |

## 4. Que melhorias vocês fizeram ou fariam na coordenação multiagente?

### Melhorias feitas

| Melhoria | Efeito |
|---|---|
| Da fila (v1) à conversa com regras (v4): memória por agente, mesa redonda, réplica e o ATLAS só arbitrando o que sobra | Com o mesmo modelo, a v4 acha o mesmo que a v1, e cada passo pode ser conferido. A v3, que conversava sem regras, caiu para 3 de 10. Veja `comparativo-versoes.md`. |
| Conferências em código (objeção com citação, cópias, repetições, artigos de lei, notas e orçamento) | Com o modelo de 2B, o código barra de 15 a 17 itens por auditoria; com o Gemma, de 0 a 2 |
| As correções de 24/11 (aceite conferido, escopo da arbitragem, item f) | A mesma auditoria no PC caiu de 36 para 19 minutos e passou a ser aprovada de primeira (execuções 70 e 74) |
| Arbitragem pulada quando não sobra conflito | Cerca de 3,5 min a menos no PC |
| Parada determinística: no máximo 1 rodada de correção | Nenhuma auditoria passou de 2 relatórios |
| Novas tentativas quando a API recusa | O Gemma terminou a auditoria mesmo com 45 de 60 pedidos recusados |
| O mesmo workflow em três fornecedores (LM Studio, Google, Groq), trocando só a credencial | Gemma: 8,3 de 10 em média; GPT-OSS no Groq: 8 de 10 |
| Front-end com a entrada e a saída de cada agente | Toda auditoria pode ser conferida passo a passo |

### O que faríamos
1. Não deixar a arbitragem manter um risco HIGH sem uma correção que o elimine.
2. Obrigar o relatório a ter pelo menos um risco por área, para os de requisitos não se perderem.
3. Tirar do plano do ATLAS a suposição de que as decisões do fornecedor são fixas.
4. Traduzir o relatório final para o português do cliente.
5. Repetir cada teste 3 vezes e pedir a uma pessoa uma nota às cegas.
6. Rodar os 6 especialistas em paralelo na nuvem, onde o limite da API permite.
