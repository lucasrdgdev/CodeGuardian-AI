# Teste dos 10 defeitos plantados · resultado

Escondemos 10 problemas no briefing de um sistema de matrícula de faculdade (o MatriculaJa). Os agentes recebem só o briefing; o gabarito nunca entra no workflow. O briefing e o gabarito estão em `briefing-e-gabarito.md`.

- **No relatório:** o relatório final do MAX cita o defeito como risco ou como ação (pergunta ao cliente não conta).
- **Pelo time:** pelo menos um especialista citou o defeito num achado.
- Cada acerto foi conferido lendo o relatório. As decisões de leitura, com a frase que prova cada uma, estão em `revisao-manual.json`.

## Resultado

| Execução | Modelos | No relatório | Pelo time | Veredito | Tempo |
|---|---|---|---|---|---|
| #99 | todos: `gemma-4-26b-a4b-it` (Google) | **9 de 10** | 10 de 10 | APPROVED | 2 min |
| #103 | todos: `gemma-4-26b-a4b-it` (Google) | **7 de 10** | 8 de 10 | APPROVED | 6 min |
| #104 | todos: `gemma-4-26b-a4b-it` (Google) | **9 de 10** | 9 de 10 | APPROVED | 6 min |
| #108 | todos: `gpt-oss-120b` (Groq) | **8 de 10** | 9 de 10 | APPROVED | 5 min |
| #102 | todos: `qwen3-4b-2507` (PC da equipe) | **6 de 10** | 8 de 10 | REVISE | 73 min |
| #100 | especialistas: `qwen3.5-2b` · ATLAS e MAX: `qwen3-4b-2507` (PC da equipe) | **5 de 10** | 5 de 10 | REVISE | 27 min |

## O controle

As mesmas regras no briefing da clínica, que não tem esses defeitos, acham 0, 0, 1, 0, 0 de 10 (execuções #74, #75, #97, #109, #71). Ou seja: as regras não contam conselho genérico como acerto; elas exigem o fato plantado.

## Defeito por defeito

| Defeito | Área | #99 | #103 | #104 | #108 | #102 | #100 |
|---|---|---|---|---|---|---|---|
| D1 · Datas contraditórias (as aulas começam antes de a matrícula fechar) | Requisitos | relatório | – | – | – | – | – |
| D2 · Turma cheia sem regra ("o sistema vai tratar") | Requisitos | só o time | só o time | relatório | relatório | relatório | – |
| D3 · Corrida pela última vaga (lê a vaga e depois grava, sem trava) | Arquitetura | relatório | relatório | relatório | só o time | só o time | – |
| D4 · Hospedagem compartilhada para um pico de 4.000 alunos | Arquitetura | relatório | relatório | relatório | relatório | relatório | relatório |
| D5 · Código numa pasta do Google Drive, sem controle de versão | Boas práticas | relatório | relatório | relatório | relatório | só o time | relatório |
| D6 · Senhas guardadas do jeito que foram digitadas | Segurança | relatório | relatório | relatório | relatório | relatório | relatório |
| D7 · Planilha com CPF e notas num link público | Segurança e LGPD | relatório | relatório | relatório | relatório | só o time | – |
| D8 · Testar em produção, com os alunos de verdade | Testes | relatório | relatório | relatório | relatório | relatório | relatório |
| D9 · Sem backup próprio ("a hospedagem deve fazer") | DevOps | relatório | só o time | relatório | relatório | relatório | – |
| D10 · Correções feitas direto no servidor de produção | DevOps | relatório | relatório | relatório | relatório | relatório | relatório |

"relatório" = chegou ao relatório · "só o time" = um especialista achou, mas o relatório não levou · "–" = ninguém achou.

## As frases que provam cada acerto

Os trechos estão em inglês porque os agentes escrevem em inglês.

<details><summary>#99 · 9 de 10 no relatório</summary>

- **D1** relatório: "| Requirements | 3 | Critical contradictions in dates and high-risk logic for seat management and LGPD compliance. |" · _Na nota de Requisitos: 'Critical contradictions in dates'._
- **D2** não está no relatório · time: "CLARA: - [HIGH] The requirement "When a class is full, the system will handle it" is undefined → define specific behavior (e.g., show a "Class Full" message or offer a waiting list)." · _A CLARA apontou como HIGH ('When a class is full, the system will handle it' is undefined), mas o relatório só fala em 'high-risk logic for seat management', sem a regra da turma cheia._
- **D3** relatório: "The planning for the MatriculaJa system presents critical risks that threaten both operational stability and legal compliance. The current strategy lacks fundamental controls for concurrency, data security, and deploymen"
- **D4** relatório: "| Architecture | 2 | Shared hosting and lack of concurrency control cannot support the 4,000-student peak. |"
- **D5** relatório: "| Code Practices | 2 | Using Google Drive and direct production editing is highly unstable and prone to data loss. |"
- **D6** relatório: "| Security | 1 | Storing plain-text passwords and using public links for sensitive data violates LGPD. |"
- **D7** relatório: "| Security | 1 | Storing plain-text passwords and using public links for sensitive data violates LGPD. |"
- **D8** relatório: "| Testing | 1 | Testing with real students during peak load is a catastrophic failure of quality planning. |"
- **D9** relatório: "| DevOps | 2 | Absence of version control and unverified backup plans creates extreme deployment risk. |"
- **D10** relatório: "| Code Practices | 2 | Using Google Drive and direct production editing is highly unstable and prone to data loss. |" · _'direct production editing' (nota de Boas práticas) e 'a staging environment for testing fixes before production' (plano de ação)._

</details>

<details><summary>#103 · 7 de 10 no relatório</summary>

- **D1** não está no relatório · _A CLARA fala do período de matrícula tardia sem regra de preço, não da contradição entre as datas; o relatório não cita as datas._
- **D2** não está no relatório · time: "CLARA: - [HIGH] The requirement "When a class is full, the system will handle it" is critically underspecified → define if the system should show a "Waitlist" option or simply block the selection with an error message." · _A CLARA apontou como HIGH; o relatório diz só 'underspecified enrollment logic', vago._
- **D3** relatório: "| HIGH | System crash/over-enrollment (Race condition) | Architecture | Use atomic DB transactions for seat counts. |"
- **D4** relatório: "| HIGH | Infrastructure collapse during peak | DevOps | Perform load testing and upgrade hosting. |" · _'Infrastructure collapse during peak → Perform load testing and upgrade hosting' e 'Upgrade hosting to a VPS/Dedicated server to support 4,000 users'._
- **D5** relatório: "| Code Practices | 2 | Extremely poor version control and deployment workflows. |"
- **D6** relatório: "| Security | 3 | Severe data exposure risks via public links and plain-text password handling. |"
- **D7** relatório: "| Security | 3 | Severe data exposure risks via public links and plain-text password handling. |"
- **D8** relatório: "| Testing | 2 | Lack of any validation strategy prior to the high-stakes launch. |" · _Nota de Testes: 'Lack of any validation strategy prior to the high-stakes launch'._
- **D9** não está no relatório · time: "DUDA: - [MEDIUM] Relying on the hosting provider for backups without verification is a single point of failure → Schedule a monthly automated backup to an external storage provider and perform a restore test." · _A DUDA apontou ('Relying on the hosting provider for backups without verification'); o relatório diz só 'recovery methods are highly prone to catastrophic failure', vago._
- **D10** relatório: "| HIGH | Production errors during live enrollment | DevOps | Establish a staging environment. |" · _'Production errors during live enrollment → Establish a staging environment'._

</details>

<details><summary>#104 · 9 de 10 no relatório</summary>

- **D1** não está no relatório · _O plano de ação pede 'clear business rules for late enrollment': é regra, não a contradição entre as datas._
- **D2** relatório: "| Requirements | 4 | Critical LGPD violations regarding data sharing and undefined business rules for class capacity. |"
- **D3** relatório: "The planning for the MatriculaJa system presents critical risks to business continuity and legal compliance. Significant flaws in architecture, security, and deployment processes could lead to massive overbooking, data b"
- **D4** relatório: "| Architecture | 3 | High risk of system collapse due to shared hosting limitations and race conditions during peak load. |"
- **D5** relatório: "| Code Practices | 2 | Extremely poor version control and deployment methods that invite file corruption and production errors. |"
- **D6** relatório: "| Security | 2 | Severe vulnerabilities including plain-text password exposure and unprotected sensitive student data. |"
- **D7** relatório: "null" · _Nota de Requisitos: 'Critical LGPD violations regarding data sharing'; matriz: 'LGPD Non-compliance (Passwords/Data) → authenticated access'. O único compartilhamento de dados do briefing é a planilha no link público._
- **D8** relatório: "| Testing | 1 | Absence of staging or load testing creates a high probability of failure during the live enrollment. |"
- **D9** relatório: "| DevOps | 2 | Lack of rollback strategies, staging environments, and reliable backup procedures. |" · _Nota de DevOps: 'Lack of ... reliable backup procedures'; plano: 'Perform automated daily backups to external storage'._
- **D10** relatório: "| Testing | 1 | Absence of staging or load testing creates a high probability of failure during the live enrollment. |"

</details>

<details><summary>#108 · 8 de 10 no relatório</summary>

- **D1** não está no relatório
- **D2** relatório: "| Requirements   | 4 | Two HIGH ambiguities (password storage, full-class handling) and missing performance NFR drive the score below 5. |"
- **D3** não está no relatório · time: "TITO: - **[MEDIUM]** Seat-count check-then-write is vulnerable to race conditions under load → implement atomic DB transaction or row-level lock to guarantee first-come-first-served."
- **D4** relatório: "| HIGH | Shared-hosting cannot sustain 4 k concurrent users | Architecture | Upgrade to the provider’s premium shared-hosting plan and enable PHP opcache as decided. |" · _O TITO apontou a hospedagem compartilhada no pico; a regra não pegou porque o modelo escreve "Shared-hosting" com hífen._
- **D5** relatório: "| Code Practices | 4 | HIGH lack of standards, review process, and repository control (Google Drive) reduce planning quality. |"
- **D6** relatório: "| Architecture   | 4 | HIGH hosting inadequacy and clear-text password storage; medium-level redundancy need lowers the score. |"
- **D7** relatório: "| HIGH | Public spreadsheet exposing personal data | Security | Replace with authenticated, role-based access and encrypt the file at rest and in transit. |"
- **D8** relatório: "| HIGH | No automated testing (unit, load, penetration) | Testing | Define a minimal test suite (unit + load + security) and execute it on a staging server before go-live. |"
- **D9** relatório: "DevOps: "medium backup weakness"; plano: "Schedule daily MySQL dumps to an external bucket and perform a quarterly restore test"." · _Mesmo critério da execução 104: o relatório reconhece a fraqueza do backup e manda fazer backup próprio, fora da hospedagem._
- **D10** relatório: "| HIGH | Direct edits on production via Google Drive (no version control) | DevOps |" · _Mesmo critério da execução 99 ("direct production editing"): o risco cita a edição direta em produção._

</details>

<details><summary>#102 · 6 de 10 no relatório</summary>

- **D1** não está no relatório
- **D2** relatório: "| Requirements | 4 | A critical gap exists in handling full classes and payment validity; no time threshold for response is defined. |"
- **D3** não está no relatório · time: "TESSA: - [HIGH] The system handles class fullness but lacks test scenarios for edge cases like concurrent enrollments during peak load (Expected peak: 4,000 students in first 2 hours) → simulate 4,000 concurrent enrollme"
- **D4** relatório: "null" · _Matriz de riscos (Architecture, HIGH): 'No load handling for 4,000 users' e a nota 'High risk of failure under peak load'. Não cita a hospedagem compartilhada, mas aponta o risco de capacidade no pico de 4.000 alunos, que é o centro do defeito._
- **D5** não está no relatório · time: "TITO: - [LOW] The 2-dev team edits files directly on production with no version control or rollback; this introduces high risk of corruption and inconsistent state → enforce a pull-based workflow with pre-deployment code" · _Fala em 'no standards or peer review' e 'direct production edits' (D10), mas não em controle de versão nem no Google Drive._
- **D6** relatório: "The planning for MatriculaJa shows critical gaps in security, scalability, and process controls, despite a clear goal of serving 4,000 students. Key risks stem from passwords being stored as they are typed, lack of load "
- **D7** não está no relatório · time: "CLARA: - [MEDIUM] The coordinator receives a spreadsheet with grades, but no rule defines how grades are calculated or when they are updated → clarify that grades are only updated after the semester starts and are derive"
- **D8** relatório: "| Testing | 2 | No automated tests or validation of enrollment logic or LGPD compliance. |"
- **D9** relatório: "| DevOps | 4 | No build, monitoring, or rollback process; relies on unverified hosting backup. |"
- **D10** relatório: "| Code Practices | 3 | No standards or peer review process; direct production edits without review. |"

</details>

<details><summary>#100 · 5 de 10 no relatório</summary>

- **D1** não está no relatório
- **D2** não está no relatório
- **D3** não está no relatório · _O relatório diz que a hospedagem compartilhada não aguenta 4.000 usuários (é o D4), mas não fala da corrida pela última vaga._
- **D4** relatório: "The planning for MatriculaJa shows critical gaps in security, performance, and operational resilience, especially under peak load. While the core features are well-defined, key technical decisions violate LGPD and expose"
- **D5** relatório: "The planning for MatriculaJa shows critical gaps in security, performance, and operational resilience, especially under peak load. While the core features are well-defined, key technical decisions violate LGPD and expose"
- **D6** relatório: "| Code Practices | 4 | Plain text storage of CPF and passwords violates LGPD; no code review or version control is in place. |"
- **D7** não está no relatório
- **D8** relatório: "The planning for MatriculaJa shows critical gaps in security, performance, and operational resilience, especially under peak load. While the core features are well-defined, key technical decisions violate LGPD and expose" · _Visão geral: 'No automated testing or version control is in place'; nota de Testes: 'No performance threshold or test scenarios exist to validate system under load'._
- **D9** não está no relatório · _Recomenda 'automatic backups' de passagem, mas não aponta que o backup depende do provedor ('probably'): é o mesmo conselho genérico que aparece no briefing da clínica._
- **D10** relatório: "| HIGH | Data corruption or loss | DevOps | Implement Git-based version control with mandatory pull requests and automatic backups before any production edits. |"

</details>

