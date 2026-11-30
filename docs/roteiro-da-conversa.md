# Roteiro da conversa: como o ATLAS conduziu o time

Uma auditoria real, passo a passo: a **execução 108**, no briefing da faculdade com 10 defeitos plantados, com o GPT-OSS 120B no Groq. Foram 5,3 minutos, 17 falas, relatório aprovado de primeira e 8 dos 10 defeitos achados.

Os agentes falam em inglês; aqui vai o sentido em português, com trechos curtos do original. A conversa completa, sem edição, está no arquivo de evidências da execução 108 (`v4-conversation/runs/`; na entrega, `5-sistema/evidencias/`).

## 0. A entrada

O cliente, a Faculdade Horizonte, descreve o MatriculaJa: matrícula online para 6.000 alunos, pico de 4.000 nas duas primeiras horas, 2 desenvolvedores, 6 semanas e orçamento limitado. No meio do texto há 10 problemas escondidos: senhas guardadas como digitadas, planilha com CPF num link público, código numa pasta do Google Drive e outros.

## 1. O ATLAS planeja

O ATLAS não audita: ele resume o sistema, define o escopo e faz duas perguntas para cada especialista. Por exemplo, para a arquitetura: *"Does the chosen shared-hosting environment support the expected 4,000 concurrent sessions and rapid scaling?"* (a hospedagem compartilhada aguenta 4.000 sessões e cresce rápido?).

Ele também escreveu uma suposição que vai pesar lá na frente: *"Assumes the vendor's decisions (shared hosting, 2 devs, no QA, direct file edits) are fixed for this audit"* (as decisões do fornecedor são fixas).

## 2. Cada especialista dá o seu parecer, sozinho

Cada um recebe o briefing e o plano, e lista os achados com a gravidade (HIGH, MEDIUM, LOW) e a correção.

| Agente | O achado principal |
|---|---|
| CLARA (requisitos) | "When a class is full, the system will handle it" não diz o que acontece; definir lista de espera ou mensagem, com critério de aceite |
| TITO (arquitetura) | 4.000 usuários em 2 horas passam do limite de uma hospedagem compartilhada; a leitura da vaga seguida da gravação permite vender a mesma vaga duas vezes |
| BETO (boas práticas) | Código editado direto numa pasta do Google Drive; adotar Git com pull request |
| VERA (segurança) | Senhas guardadas como digitadas; planilha com CPF num link público |
| TESSA (testes) | "Test on the first day of enrollment" com os alunos de verdade; criar testes antes e um teste de carga |
| DUDA (DevOps) | Sem controle de versão e sem pipeline; backup "provavelmente" feito pela hospedagem, sem teste de restauração |

## 3. A mesa redonda

Um de cada vez, cada especialista lê os colegas e concorda (AGREE) ou contesta (OBJECT), sempre citando o briefing.

- A CLARA concordou com a VERA: o requisito da planilha precisa exigir acesso autenticado para cumprir a LGPD.
- O BETO contestou a DUDA: *"The briefing states 'The code is kept in a shared Google Drive folder' ... mandating Git would break the stated constraint"* (o briefing diz que o código fica no Drive, então exigir Git quebra a decisão). É o mesmo BETO que pediu Git no parecer: a suposição do plano do ATLAS pesou mais.
- A DUDA concordou com o TITO e somou a visão dela: a hospedagem também não escala sozinha.

O código conferiu as falas e barrou uma objeção da VERA que não citava o briefing, e duas objeções repetidas, uma dela e uma da DUDA.

## 4. A réplica

Quem foi contestado responde. A DUDA defendeu (DEFEND): os achados dela que ficaram (backup verificado, ambiente de teste e plano de volta) não dependem do Git.

O código também levantou um conflito por conta própria. O TITO recomendou *"migrate to a VPS or cloud instance"*, e o briefing diz "limited budget".

O código também devolveu 6 achados HIGH que os especialistas tinham deixado de fora da lista final voltaram para o relatório.

## 5. O ATLAS arbitra o que sobrou

Sobraram dois conflitos, e o ATLAS decidiu:

1. BETO x DUDA: *"Keep Google Drive as the sole code repository but enforce manual peer-review checkpoints"* (manter o Drive, com revisão manual antes de salvar).
2. O orçamento x TITO: subir para o plano compartilhado premium do mesmo provedor e ligar o cache do PHP, em vez de VPS ou nuvem.

As duas decisões cabem no orçamento, mas a primeira mantém um defeito grave. É a melhoria que falta: a arbitragem não pode manter um risco HIGH sem uma correção que o elimine.

## 6. O MAX escreve o relatório

O MAX junta tudo para o cliente:
- Notas de 0 a 10: requisitos 4, arquitetura 4, boas práticas 4, segurança 3, testes 3, DevOps 4. Cada nota vem com uma frase de justificativa.
- Matriz com 5 riscos HIGH:
  - senhas guardadas como digitadas;
  - planilha pública;
  - hospedagem que não aguenta o pico;
  - nenhum teste automático;
  - edição direta pelo Google Drive.
- Plano de ação em três fases (antes de começar, durante, contínuo) e perguntas para o cliente.

Ele seguiu as decisões do ATLAS, inclusive a de manter o Drive.

## 7. O ATLAS revisa, e o código confere junto

O código conferiu sozinho três itens, e o ATLAS respondeu os outros:

| Item | Quem confere | Resultado |
|---|---|---|
| a) cada risco HIGH está numa área com nota 5 ou menos | código | ok |
| b) o relatório segue as decisões da arbitragem | ATLAS | ok |
| c) nenhum fato inventado | ATLAS | ok |
| d) cada ação diz o que fazer | ATLAS | ok |
| e) nenhum artigo de lei fora do briefing | código | ok |
| f) nenhuma recomendação acima do orçamento | código | ok |

**Veredito: APPROVED**, sem rodada de correção. O fluxo para aqui. Se fosse REVISE, o MAX teria uma única chance de corrigir, porque o contador do workflow não deixa passar disso.

## Conclusão

Nessa execução os seis especialistas acharam 9 dos 10 defeitos, e 8 chegaram ao relatório. O código descartou objeções sem citação, trouxe de volta achados graves que tinham ficado de fora e transformou uma recomendação cara em conflito para o ATLAS.

Teve dois problemas. A suposição no plano do ATLAS ("as decisões do fornecedor são fixas") fez o time contestar o Git, e a arbitragem acabou mantendo o Google Drive. E 2 defeitos não chegaram ao relatório: a corrida pela última vaga (o TITO viu, mas o MAX não levou) e as datas contraditórias (ninguém viu).

Na execução 99, com o Gemma 4 e o mesmo briefing, ninguém contestou ninguém: os seis concordaram, o ATLAS não precisou arbitrar e o relatório achou 9 de 10.
