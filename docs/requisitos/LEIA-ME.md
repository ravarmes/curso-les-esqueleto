# Requisitos (atividade 01)

| Arquivo | De onde vem | Quem lê |
|---|---|---|
| `requisitos.md` | `npm run specs`, a partir do Backup JSON em `docs/case/` | as pessoas e o agente de IA |
| `<SIGLA>-DocumentoDeRequisitos.html` | exportado do VargasCode CASE em **HTML (Web)** | as pessoas: tem os protótipos de tela |

Troque `<SIGLA>` pela sigla do seu projeto, como em `BIB-DocumentoDeRequisitos.html`. Se os requisitos mudarem, rode `npm run specs` e
exporte o HTML de novo.

No CASE, cada regra de negócio é um item da lista **Regras de Negócio**, com um número que não muda: `RN-01`, `RN-02`. O
`requisitos.md` traz todas. Cada spec traz só as regras que os critérios dela citam, os requisitos não funcionais ligados aos
requisitos dela e os que valem para o sistema todo.
