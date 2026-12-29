# Projeto do VargasCode CASE (atividade 01 em diante)

Salve aqui o seu projeto: no [VargasCode CASE](https://case.vargascode.com.br), clique em **Backup JSON** e guarde o arquivo
nesta pasta, com o nome que ele já traz: `<SIGLA>-Projeto.json`.

Depois de cada mudança no CASE:

1. salve o Backup JSON por cima do anterior. Se o navegador salvou como `BIB-Projeto (1).json`, apague o antigo e tire o ` (1)`;
2. rode `npm run specs`, que escreve os arquivos da tabela abaixo;
3. rode `git add docs specs AGENTS.md`, leia a diferença com `git diff --staged` e faça o commit do JSON junto com o que saiu dele.

| O que você escreve no CASE | Onde vai parar | Atividade |
|---|---|---|
| Documento de Requisitos | `docs/requisitos/requisitos.md` | 01 |
| Modelo de Domínio | `docs/dominio.md` | 02 |
| Casos de Uso | `specs/NNN-<contexto>/spec.md` | 04 |
| Diagrama de Classes | `docs/analise/classes.md` | 05 |
| Visão geral, contextos e linguagem ubíqua | `AGENTS.md`, entre as marcas `[specs:…]` | 01 e 02 |

Deixe aqui um arquivo só do seu projeto. Com dois, o comando não sabe de qual tirar os documentos.

**O comando avisou que um arquivo não foi gerado do CASE?** Alguém o escreveu à mão, e ele não passa por cima. Leve o conteúdo para o CASE,
apague o arquivo e rode de novo.

<!-- [exemplo:inicio] -->
O `exemplo-acervo.json` é o projeto do módulo de exemplo. Importe-o no CASE e compare com `specs/001-exemplo-acervo/spec.md`.
Enquanto o seu projeto não está aqui, é dele que saem os documentos da tabela. Quando não precisar mais do exemplo, não apague o arquivo à
mão: `npm run remover:exemplo` tira o exemplo inteiro.
<!-- [exemplo:fim] -->
