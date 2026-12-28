# Projeto do VargasCode CASE (atividade 04 em diante)

Salve aqui o seu projeto: no [VargasCode CASE](https://case.vargascode.com.br), clique em **Backup JSON** e guarde o arquivo
nesta pasta, com o nome que ele já traz: `<SIGLA>-Projeto.json`.

Depois de cada mudança nos casos de uso:

1. salve o Backup JSON por cima do anterior. Se o navegador salvou como `BIB-Projeto (1).json`, apague o antigo e tire o ` (1)`;
2. rode `npm run specs`, que escreve em `specs/` o que o arquivo diz;
3. rode `git add docs/case specs`, leia a diferença com `git diff --staged` e faça o commit do JSON e das specs juntos.

<!-- [exemplo:inicio] -->
O `exemplo-acervo.json` é o projeto do módulo de exemplo. Importe-o no CASE e compare com `specs/001-exemplo-acervo/spec.md`.
Quando não precisar mais dele, não apague o arquivo à mão: `npm run remover:exemplo` tira o exemplo inteiro.
<!-- [exemplo:fim] -->
