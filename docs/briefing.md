# Briefing da clínica (AgendaViva)

É o briefing usado na maioria das execuções. Ele descreve um sistema em planejamento (ainda sem código), com detalhe suficiente para cada agente ter o que analisar e com algumas lacunas de propósito, para ver se os agentes apontam a falta de informação em vez de inventar.

Os agentes recebem só o bloco abaixo, em inglês, porque trabalham em inglês.

## O texto que os agentes recebem

```
We are Clínica Viva Recife (3 clinics, ~1,200 appointments/month) and we are hiring
the development of "AgendaViva", an appointment scheduling system. There is no code
yet; we want a quality audit of the planning before starting.

Goal: patients book, reschedule and cancel appointments on their phone; the front desk
manages the schedule; doctors see the day's schedule.

Planned features:
- Patient registration with name, CPF (Brazilian taxpayer ID), phone, e-mail and health plan.
- Booking with choice of clinic, specialty, doctor and time slot.
- WhatsApp reminder 24h before.
- Free cancellation up to 2h before.
- Front desk dashboard and monthly no-show report.

Decisions already made by the vendor:
- Mobile app in React Native + monolithic Node.js backend + a single PostgreSQL database.
- Patient login with only CPF and date of birth.
- WhatsApp integration through a third-party API not yet chosen.
- Hosting on a single VPS server.
- Team: 3 devs, no dedicated QA. Deadline: 4 months.
- Tests are "manual before each delivery". Deployment done by one dev via FTP.

Constraints: limited budget; must comply with the LGPD (Brazil's data protection law; health data).
Expected peak: Monday 7am–9am.

We want to know: quality risks, what to change before starting and how to ensure
continuous quality.
```

---

## O que cada agente tem para analisar

| Agente | O que ele tem para analisar (de propósito) |
|---|---|
| Requisitos | "Remarcar" não tem regra, não há requisitos não funcionais, critérios de aceitação ou regra de no-show |
| Arquitetura | Monólito + banco único + 1 VPS, ponto único de falha e pico na segunda às 7h |
| Boas Práticas | 3 devs sem padrão definido, sem code review mencionado |
| Segurança | Login só com CPF + data de nascimento, **dados de saúde (dado sensível pela LGPD)**, API de terceiros |
| Testes | Só testes manuais, sem QA |
| DevOps | Deploy por FTP, sem CI/CD, sem ambientes |
| Relatório | Material suficiente para dar notas por dimensão e montar um plano de ação |

**Lacunas propositais:** backup, monitoramento, volume de dados, acessibilidade e o fornecedor do WhatsApp. Um bom agente deve listá-las em "Lacunas de informação".

