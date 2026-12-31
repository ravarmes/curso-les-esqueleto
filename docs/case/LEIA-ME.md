# Projeto do VargasCode IACASE (atividade 01 em diante)

O seu projeto mora aqui, em `<SIGLA>-Projeto.json`, e você não mexe no arquivo à mão. Uma vez só, no Chrome ou no Edge:

1. no [VargasCode IACASE](https://iacase.vargascode.com.br), clique em **Novo Projeto** e preencha;
2. clique em **Abrir › Escolher a pasta**, escolha a pasta deste repositório e confirme em **Salvar aqui**.

Daí em diante ele **se salva sozinho** neste arquivo, e o que o agente de IA mudar no arquivo aparece na tela. A cada visita, o navegador pergunta de novo se o
IACASE pode usar a pasta: clique em **Reconectar**.

| O que você escreve no IACASE | Onde vai parar | Atividade |
|---|---|---|
| Descrição do Sistema | `docs/requisitos/descricao.md` | 01 |
| Modelo Conceitual | `docs/dominio.md`, seção 6 | 02 |
| Documento de Requisitos, com as regras e os não funcionais | `docs/requisitos/requisitos.md` | 03 e 04 |
| Modelo de Domínio | `docs/dominio.md` | 05 |
| Casos de Uso | `specs/NNN-<contexto>/spec.md` | 07 |
| Diagrama de Classes | `docs/analise/classes.md` | 08 |
| Para que serve, contextos e linguagem ubíqua | `AGENTS.md`, entre as marcas `[specs:…]` | 01 e 05 |

Quem leva é o `npm run specs`, que o agente roda sozinho no começo de cada pedido. O *Modelo do Banco* faz o caminho contrário: vem das migrations, pelo
`npm run banco`.

## O caminho de uma atividade

```text
você, no IACASE                          o agente, no chat
─────────────────                        ─────────────────────────────────
01, 02, 03, 05, 06: você faz    ──────►  "Confira a atividade 02": ele aponta, você corrige
04, 07, 08: você confere        ◄──────  "Elabore a atividade 07": ele escreve, aparece na sua tela com o botão Desfazer
                     │
                     └── está bom? "Aprovado, faça o commit"
```

- Não edite no IACASE enquanto o agente escreve. Se os dois mudarem ao mesmo tempo, a ferramenta pergunta qual dos dois fica.
- O caso de uso e a classe também se fazem à mão, se você preferir. O resultado é o mesmo.

## Quando algo não funciona

- **O navegador não abre pastas** (Firefox e Safari). Use o Chrome ou o Edge. Sem eles, clique em **Backup JSON** e salve o arquivo aqui, com o nome que
  ele já traz, por cima do anterior. Para trazer de volta o que o agente mudou: **Abrir › Escolher o arquivo › Substituir**.
- **Há dois arquivos de projeto aqui.** Deixe um só: com dois, o comando não sabe de qual tirar os documentos.
- **O comando avisou que um arquivo não foi gerado do IACASE.** Alguém o escreveu à mão, e ele não passa por cima. Leve o conteúdo para o IACASE,
  apague o arquivo e rode de novo.
- **A equipe trabalha no mesmo projeto?** Rode `git pull` antes de começar e faça o commit ao terminar. Dois ao mesmo tempo, só na sala de
  **Colaborar em Grupo**, e aí um de vocês faz o commit.

<!-- [exemplo:inicio] -->
O `exemplo-acervo.json` é o projeto do módulo de exemplo. Abra-o no IACASE, em **Abrir › Escolher o arquivo**, e compare com
`specs/001-exemplo-acervo/spec.md`. Enquanto o seu projeto não está aqui, é dele que saem os documentos da tabela. Não o apague à mão: o exemplo inteiro sai no
começo da atividade 07.
<!-- [exemplo:fim] -->
