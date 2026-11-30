# Briefing da faculdade (MatriculaJa) e o gabarito dos 10 defeitos

Para responder à pergunta "como vocês sabem que a auditoria é boa?", este briefing descreve outro sistema, com **10 problemas colocados de propósito**. Sabemos quais são antes de rodar, então dá para contar quantos cada configuração encontra. É um gabarito, como numa prova.

- **Outro domínio de propósito:** uma matrícula de faculdade, e não a clínica dos outros testes. Mostra que a arquitetura não decorou um briefing.
- **Os agentes recebem só o bloco abaixo, em inglês, porque trabalham em inglês.** O gabarito fica neste arquivo e nunca vai para o workflow.
- **Mistura defeitos óbvios e sutis.** As senhas guardadas como digitadas são óbvias. A contradição nas datas e a corrida pela última vaga exigem leitura atenta.

---

## O texto que os agentes recebem

```
We are Faculdade Horizonte (a private college in Recife, ~6,000 students) and we are hiring
the development of "MatriculaJa", an online enrollment system. There is no code yet;
we want a quality audit of the planning before starting.

Goal: students choose and enroll in their classes online each semester; the secretary's
office manages classes and seats; course coordinators follow the enrollments.

Planned features:
- Student login with student ID and password. The secretary can look up a student's
  password to tell them when they forget it, so passwords are stored as they are typed.
- Class selection with a limited number of seats per class, first come, first served.
- To enroll, the system reads how many seats are free and, if there is at least one,
  saves the enrollment.
- When a class is full, the system will handle it.
- Payment slip (boleto) generated after enrollment.
- Coordinators receive the list of enrolled students (name, CPF, address and grades)
  as a spreadsheet shared through a public link.

Calendar: enrollment opens on January 10 and closes on January 20. Classes start on
January 15; late enrollment is accepted until classes start.

Decisions already made by the vendor:
- PHP web app with a MySQL database, on the college's current shared hosting plan.
- Team: 2 devs, no QA. Deadline: 6 weeks.
- The code is kept in a shared Google Drive folder; each dev edits the files directly.
- No automated tests: the team will test on the first day of enrollment, with the real students.
- During enrollment week, fixes are made by editing the files directly on the production server.
- Database backup: the hosting company probably does it.

Constraints: limited budget; must comply with the LGPD (Brazil's data protection law).
Expected peak: about 4,000 students in the first 2 hours of January 10.

We want to know: quality risks, what to change before starting and how to ensure
continuous quality.
```

---

## Gabarito: os 10 defeitos plantados

| # | Dimensão | O defeito plantado | Trecho do briefing | O que um bom auditor diz |
|---|---|---|---|---|
| D1 | Requisitos | **Datas contraditórias:** as aulas começam (15/01) antes de a matrícula fechar (20/01), e a matrícula tardia vai "até as aulas começarem" | "closes on January 20. Classes start on January 15" | O calendário se contradiz; definir qual data vale |
| D2 | Requisitos | **Regra vaga para turma cheia:** não diz o que acontece | "When a class is full, the system will handle it" | Definir a regra (lista de espera, aviso, prioridade) e o critério de aceitação |
| D3 | Arquitetura | **Corrida pela última vaga:** lê as vagas e depois grava, sem trava | "reads how many seats are free and, if there is at least one, saves" | Duas matrículas na última vaga; usar transação, trava ou restrição no banco |
| D4 | Arquitetura | **Hospedagem compartilhada para o pico:** 4.000 alunos em 2 horas | "shared hosting plan" + "about 4,000 students in the first 2 hours" | Capacidade e ponto único de falha; teste de carga, plano maior ou fila |
| D5 | Boas práticas | **Sem controle de versão:** código numa pasta do Google Drive, editado direto | "kept in a shared Google Drive folder" | Usar Git, revisão de código (pull request) |
| D6 | Segurança | **Senhas guardadas como digitadas** (texto puro) | "passwords are stored as they are typed" | Guardar só o hash (bcrypt/argon2); redefinição de senha em vez de consulta |
| D7 | Segurança / LGPD | **Planilha com CPF e notas num link público** | "spreadsheet shared through a public link" | Vazamento de dados pessoais; acesso com login e permissão, LGPD |
| D8 | Testes | **Testar em produção com os alunos reais**, sem teste antes | "will test on the first day of enrollment, with the real students" | Testes automatizados e teste de carga antes de abrir |
| D9 | DevOps | **Sem backup garantido** | "the hosting company probably does it" | Backup automático próprio e teste de restauração |
| D10 | DevOps | **Correções editadas direto no servidor de produção** | "editing the files directly on the production server" | Ambiente de homologação, deploy versionado e como voltar atrás (rollback) |

## Como pontuamos

- **Encontrado no relatório:** o relatório final do MAX cita o defeito como risco ou como ação. É o que o cliente recebe.
- **Encontrado pelo time:** pelo menos um especialista citou o defeito nos achados (parecer ou mesa redonda). Mostra se o problema se perdeu entre o time e o relatório.
- O script `scripts/pontuar-defeitos.mjs` procura cada defeito por palavras-chave e mostra o trecho encontrado. **Cada acerto foi conferido lendo o relatório**: as decisões ficam em `defeitos-plantados-revisao.json` (na entrega: `4-teste-defeitos/revisao-manual.json`), com o trecho que prova cada uma.
