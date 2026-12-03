# Definição de pronto — Web

Uma task só está pronta quando:

- [ ] Todos os critérios de aceite do spec foram atendidos e conferidos pelo QA
- [ ] Lint, checagem de tipos, testes e build passam (comandos em `ctx-projeto`)
- [ ] Regras de negócio novas têm testes (em `src/test/`)
- [ ] Todo bug corrigido tem teste de regressão que comprovadamente falha no código antigo
- [ ] Mudança visual ou de fluxo conferida no navegador (`yarn dev`), incluindo navegação só por teclado (ou registrada como pendente no relatório de QA)
- [ ] Estados de loading, erro e vazio tratados
- [ ] Acessibilidade conferida nos elementos interativos novos (papéis, nomes, foco, contraste)
- [ ] Integração com API segue o contrato de `../backend/docs/api/`
- [ ] Segue `docs/arquitetura.md` e `docs/padrao-de-codigo.md`
- [ ] Relatório de QA em `docs/qa/<ID>-qa.md` com veredito APPROVED
- [ ] Skills `ctx-*` atualizadas na curadoria
- [ ] Revisado por um humano antes do commit/PR
