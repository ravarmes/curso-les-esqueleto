# Requisitos (atividade 01)

| Arquivo | De onde vem | Quem lê |
|---|---|---|
| `requisitos.md` | `npm run specs`, a partir do Backup JSON em `docs/case/` | as pessoas e o agente de IA |
| `<SIGLA>-DocumentoDeRequisitos.html` (opcional) | exportado do VargasCode CASE em **HTML (Web)** | o cliente: tem os protótipos de tela |

Se os requisitos mudarem, salve o Backup JSON de novo e rode `npm run specs`. O HTML só é preciso quando você for mostrar o documento a
alguém de fora do projeto; exporte na hora, para não guardar uma versão velha. Troque `<SIGLA>` pela sigla do seu projeto, como em
`BIB-DocumentoDeRequisitos.html`.

No CASE, cada regra de negócio é um item da lista **Regras de Negócio**, com um número que não muda: `RN-01`, `RN-02`. O
`requisitos.md` traz todas. Cada spec traz só as regras que os critérios dela citam, os requisitos não funcionais ligados aos
requisitos dela e os que valem para o sistema todo.
