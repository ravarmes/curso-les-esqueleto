# Nome do seu projeto

Projeto feito com o processo PDS/LES, do curso Laboratório de Engenharia de Software: um monólito modular em TypeScript, com a API em Hono, o
banco em PostgreSQL e o front em React. O esqueleto já traz login, auditoria, um módulo de exemplo e as verificações.
O que falta é o seu sistema.

> Troque o título e este parágrafo pela descrição do seu sistema.

## Primeiros passos

Você precisa do [Node.js 22](https://nodejs.org) (22.13 ou mais novo) e do Git. Não precisa instalar banco: na sua máquina, a API usa um
PostgreSQL em memória.

```bash
npm install
npm run dev
```

Em outro terminal:

```bash
npm run dev:web
```

Abra <http://localhost:5173> e entre com `administrador@exemplo.br` e a senha `senha-de-teste`. Há uma conta de teste para cada
papel de `packages/contract/src/papeis.ts`, com o e-mail `<papel>@exemplo.br`: trocou os papéis, trocam as contas.

<!-- [exemplo:inicio] -->
A tela que aparece é a do Acervo, o módulo de exemplo.

<!-- [exemplo:fim] -->
O banco nasce vazio a cada partida da API. Se as suas telas precisam de um cadastro para começar, ponha-o em
`apps/api-node/src/dados-de-teste.ts`.

Confira se está tudo certo:

```bash
npm run verificar
```

A tabela do fim precisa sair toda `ok`. O aviso sobre o `AGENTS.md` é esperado: ele passa a descrever o seu sistema quando você salvar
o projeto do VargasCode IACASE em `docs/case/`, nas atividades 01 a 05.

Sem Node na máquina? No GitHub, use **Code › Codespaces › Create codespace**. O ambiente abre no navegador já pronto, e os
comandos são os mesmos.

## As 15 atividades

O projeto vai da descrição do cliente ao sistema no ar em 15 atividades. Cada uma acontece em um de três lugares: no
[VargasCode IACASE](https://iacase.vargascode.com.br), no chat do seu agente de IA ou no terminal.

| Atividade | Quem faz a primeira versão | Onde você confere |
|---|---|---|
| 01 · Descrever o sistema | você, no IACASE | IACASE |
| 02 · Elaborar o modelo conceitual | você, no IACASE | IACASE |
| 03 · Levantar os requisitos | você, no IACASE | IACASE |
| 04 · Identificar regras de negócio e requisitos não funcionais | você começa no IACASE, o agente completa | IACASE |
| 05 · Definir os contextos delimitados | você, no IACASE | IACASE |
| 06 · Elaborar o cronograma | você, no IACASE | IACASE |
| 07 · Elaborar os casos de uso | o agente, aos poucos | IACASE |
| 08 · Elaborar o diagrama de classes | o botão **Gerar Classes** começa, o agente completa | IACASE |
| 09 · Registrar as decisões de arquitetura | o agente lista, você escolhe, ele escreve | `docs/adr/` |
| 10 · Elaborar o modelo do banco | o agente | IACASE, em *Modelo do Banco* |
| 11 · Especificar a fatia | o agente pergunta, você responde, ele escreve | `specs/` |
| 12 · Implementar a fatia com TDD | o agente: o teste e, com o seu *Aprovado*, o código | o editor |
| 13 · Elaborar a interface gráfica | o agente, do mesmo jeito | o navegador |
| 14 · Verificar a fatia | o agente revisa | o terminal, com `npm run verificar`, e o pull request |
| 15 · Implantar | você, com o roteiro do agente | o endereço publicado |

As atividades de 11 a 14 se repetem para cada caso de uso. A 15 pode acontecer a cada entrega.

**No chat, as frases são sempre as mesmas**, com qualquer agente:

| Você diz | Ele faz |
|---|---|
| `Elabore a atividade 07` · `Elabore a atividade 11 do UC01` | escreve a primeira versão e para onde precisa de você |
| `Confira a atividade 02` | aponta o que falta no que você fez, sem mudar nada |
| `Aprovado` | segue para a próxima parte |
| `Aprovado, faça o commit` | fecha a atividade no Git |
| `Aprovado, faça o commit e siga` | nas atividades 12 e 13, fecha a tarefa e já começa a próxima |
| `Quero treinar a explicação do modelo do banco` | faz perguntas, uma por vez, até você explicar sem ajuda |
| `Em que atividade estou?` | mostra a situação das 15 e a próxima frase |

No terminal, o `npm run atividade` mostra a mesma situação.

## Os documentos que saem do IACASE

Você escreve uma vez, no VargasCode IACASE, com a pasta deste repositório aberta nele, e o `npm run specs` leva para cá o que as pessoas e o agente de IA
leem. O agente roda esse comando sozinho, no começo de cada pedido.

| No IACASE | Aqui |
|---|---|
| Descrição do Sistema | `docs/requisitos/descricao.md` |
| Documento de Requisitos | `docs/requisitos/requisitos.md` |
| Modelo Conceitual e Modelo de Domínio | `docs/dominio.md` |
| Diagrama de Classes | `docs/analise/classes.md` |
| Casos de Uso | um `spec.md` por contexto, em `specs/` |
| Visão geral, contextos e linguagem ubíqua | a visão, os módulos e o glossário do `AGENTS.md` |

O modelo do banco faz o caminho contrário: o `npm run banco` o lê das migrations, escreve `docs/analise/banco.md` e o leva ao IACASE, em *Modelo do Banco*. Nele
se vê qual `id` é chave estrangeira e qual é só uma coluna, porque é de outro módulo.

Nenhum dos que vêm do IACASE se edita à mão: o `npm run verificar` recusa o que estiver diferente do IACASE. O que ainda falta no IACASE aparece neles
como falta, com o número da atividade. Se a marca do topo de um deles sumir, o comando entende que o arquivo é seu: não escreve por cima,
e o `npm run verificar` passa a avisar.

## Os comandos

| Comando | O que faz |
|---|---|
| `npm run atividade` | mostra em que ponto está cada uma das 15 atividades e a próxima frase para o agente |
| `npm run dev` | sobe a API em <http://localhost:3000>. Mudou o código? Pare com Ctrl+C e rode de novo |
| `npm run dev:web` | sobe o front em <http://localhost:5173> |
| `npm test` · `npm run test:watch` | roda os testes uma vez · a cada mudança |
| `npm test -- <parte do nome>` | só os arquivos com esse nome, como `npm test -- migrations` |
| `npm run verificar` | testes, tipos, fronteiras, contrato e critérios, com uma tabela para colar no pull request |
| `npm run case` | confere o rascunho que o agente de IA escreveu no projeto do IACASE, completa os ids e mostra o que mudou |
| `npm run specs` | do projeto do VargasCode IACASE, em `docs/case/`, escreve as specs, a descrição, os requisitos, o domínio, as classes e a parte do `AGENTS.md` que descreve o sistema |
| `npm run banco` | das migrations, escreve o modelo do banco em `docs/analise/banco.md` e o leva ao IACASE. Rode depois de criar ou mudar uma |
| `npm run typecheck` · `npm run deps:check` · `npm run contract:lint` · `npm run criterios` | uma conferência por vez |
| `npm run novo:modulo -- <modulo> <modulo>…` | cria o módulo de cada contexto, com a role e o schema dele no banco |
| `npm run novo:fatia -- <modulo>/<caso-de-uso>` | cria a fatia de um caso de uso, com os critérios dele no teste e o primeiro falhando |
| `npm run remover:exemplo` | apaga o Acervo |
| `npm run agente -- <agente>` | opcional: instala os comandos do Spec Kit, para quem já trabalha com ele |
| `npm run conta:criar` | cria uma conta no banco que está no ar |
| `npm run build` · `npm start` | compila e inicia como na hospedagem |

## Onde fica cada coisa

| Pasta | O que tem | Atividade |
|---|---|---|
| `docs/case/` | o projeto do VargasCode IACASE, de onde saem as specs e os três documentos seguintes | 01 a 08 |
| `docs/requisitos/` | a descrição do sistema e os requisitos, gerados | 01, 03 e 04 |
| `docs/dominio.md` | o modelo conceitual e o modelo de domínio, gerado | 02 e 05 |
| `docs/analise/` | o `classes.md` e o `banco.md`, gerados, e os PDF e PNG que você quiser entregar | 06 a 08 e 10 |
| `docs/adr/` | as decisões de arquitetura; as quatro primeiras já estão lá | 09 |
| `contracts/` | o banco, em SQL, e o contrato da API, em OpenAPI | 10 e 11 |
| `specs/` | os casos de uso de cada contexto, com o plano e as tarefas | 07 e 11 |
| `packages/modules/` | os módulos: domínio, fatias e repositórios | 12 |
| `packages/contract/` | os papéis, os erros e os esquemas do contrato em Zod | 10 e 11 |
| `docs/telas.md` | o padrão das telas: de onde sai cada campo, as regras de uso e de acessibilidade e o teste | 13 |
| `apps/web/` | o front | 13 |
| `apps/api-node/` | a API, que liga os módulos | 12 e 15 |
| `docs/agente/` | o que o agente de IA segue em cada atividade. Você não precisa ler | |
| `packages/core/` | o núcleo, que você usa e não edita: [`docs/nucleo.md`](docs/nucleo.md) | |

## O ciclo de uma fatia

Uma fatia é um caso de uso, da rota à tela. Com o UC01 como exemplo:

1. **Especificar (11).** `Elabore a atividade 11 do UC01`. O agente cria a branch e pergunta o que o caso de uso não diz. Você responde pelo número. Ele leva
   as respostas ao IACASE e escreve a rota da API, o plano e as tarefas.
2. **Código (12).** `Elabore a atividade 12 do UC01`. Uma tarefa por vez: ele escreve o teste, mostra a falha e espera. Você lê o teste, que é o critério de
   aceite em código, e diz *Aprovado*. Só então ele escreve o código que o faz passar.
3. **Tela (13).** `Elabore a atividade 13 do UC01`. Do mesmo jeito, pelas regras de [`docs/telas.md`](docs/telas.md). O teste usa uma API de mentira: o fluxo de
   verdade quem confere é você, no navegador.
4. **Verificação (14).** Numa conversa nova, para ele não defender o que escreveu: `Elabore a atividade 14 do UC01`. Ele revisa, você decide o que se
   conserta e roda o `npm run verificar`. O pull request sai com a tabela dele.

**Que fatia vem primeiro?** A do caso de uso principal. Se ela depende de um cadastro que ainda não existe, como o de salas para
quem vai reservar uma, os registros vão para `dados-de-teste.ts`, e a tela do cadastro fica para depois. No ar, o que está em
`dados-de-teste.ts` não existe: faça as telas dos cadastros antes de entregar o sistema ao cliente.

**Prefere escrever você?** `npm run novo:fatia -- circulacao/inserir-emprestimo` tira a rota do contrato e os critérios da spec e cria um teste que falha.
Complete o primeiro critério, veja-o falhar, faça-o passar e repita com o próximo.

<!-- [exemplo:inicio] -->
O módulo de exemplo sai no começo da atividade 07: o agente roda `npm run remover:exemplo` e faz o commit. O código dele fica em
[`docs/agente/exemplo-de-fatia.md`](docs/agente/exemplo-de-fatia.md), para consulta.
<!-- [exemplo:fim] -->

## O agente de IA

Use o que você tiver: Claude Code, GitHub Copilot, Gemini CLI, Codex ou Cursor. Abra-o **na raiz deste repositório** e diga a frase. Não há nada a instalar:
todos leem o `AGENTS.md`, e ele aponta para os roteiros de [`docs/agente/`](docs/agente/LEIA-ME.md). A pasta `.claude/skills/` diz o mesmo ao Claude Code e ao
Copilot, e a `.agents/skills/`, ao Gemini CLI, ao Codex e ao Cursor.

- **Uma conversa nova por atividade.** O que importa está nos arquivos, e o agente os lê de novo. Uma conversa comprida demais erra mais.
- **Ele não seguiu o roteiro?** Diga: *Leia docs/agente/LEIA-ME.md e elabore a atividade 07*.
- **A equipe usa agentes diferentes?** Funciona: as frases e os roteiros são os mesmos.
- **Já trabalha com o Spec Kit?** `npm run agente -- copilot`, ou `claude`, `gemini`, `codex` ou `cursor`, instala os comandos dele, que seguem os mesmos
  roteiros. O comando usa o [uv](https://docs.astral.sh/uv/); se faltar, ele diz como instalar.

## Pôr no ar (atividade 15)

A API serve o front compilado, então o sistema fica num endereço só. Este roteiro usa os planos gratuitos do
[Neon](https://neon.com), para o banco, e do [Render](https://render.com), para a API.

1. **Remova o exemplo**, se ainda não removeu, e confira o `npm run verificar`.
2. **Neon.** Crie um projeto, clique em *Connect*, **desligue *Connection pooling*** e copie só o endereço, que começa com `postgresql://`. As
   migrations usam uma trava que a conexão agrupada, a que tem `-pooler` no endereço, não aceita.
3. **Render.** Em *New › Web Service*, escolha o repositório e o plano *Free*, com estas configurações. As duas últimas ficam em *Advanced*:

   | Campo | Valor |
   |---|---|
   | Build Command | `npm ci --include=dev && npm run build` |
   | Start Command | `npm start` |
   | Health Check Path | `/health/ready` |
   | Variável `DATABASE_URL` | a string de conexão do Neon |

   Ao subir, a API aplica as migrations que faltam. O Render publica de novo a cada *push* na `main`: em *Settings*, na parte *Auto-Deploy*, escolha
   *After CI Checks Pass*, e só vai ao ar o que passou no `npm run verificar` do GitHub.
4. **Contas.** As contas de teste não existem no ar. Copie `.env.exemplo` para `.env`, ponha a mesma string de conexão e
   rode `npm run conta:criar` na sua máquina, uma vez para cada papel que já tem tela. O `.env` não vai para o Git. O comando só cria a conta: quem aplica as migrations é a
   API, ao subir.
5. **Confira.** Abra `https://<projeto>.onrender.com/health/ready`, entre no sistema e percorra o fluxo principal de cada fatia. O banco nasce
   vazio: o que ainda não tem tela de cadastro entra pelo *SQL Editor* do Neon.

O plano gratuito tem limites: o Render dorme depois de 15 minutos sem visita, a primeira visita seguinte demora perto de um minuto e, enquanto dorme,
nenhuma rotina da API roda. O Neon guarda só 6 horas de histórico. Conferido em dezembro de 2026, na documentação do
[Render](https://render.com/docs/free) e do [Neon](https://neon.com/docs/introduction/plans).

A string de conexão é uma senha: ela fica no painel do Render e no seu `.env`, nunca no repositório.

**O front mora em outro repositório?** Configure `ORIGENS_PERMITIDAS` na API, com o endereço do front, e `VITE_API_URL` no build
do front, com o endereço da API. Copie para lá a pasta `apps/web/src/api/` e os tipos que ela importa, de `packages/contract/src/`.

### No ar

| | |
|---|---|
| Sistema | <!-- https://… --> |
| Versão (commit) | <!-- … --> |

## Quando algo não funciona

- **O PowerShell diz que a execução de scripts foi desabilitada.** Use o Prompt de Comando, ou libere os scripts para o seu usuário, uma
  vez só: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- **`npm run dev` diz que a porta está em uso.** Há outra API rodando: feche o outro terminal. Se a porta é de outro programa, defina `PORT`
  com outro número antes do `npm run dev` e `API_LOCAL` com o endereço novo, como `http://127.0.0.1:3001`, antes do `npm run dev:web`. No
  PowerShell, `$env:PORT=3001`.
- **O `npm install` terminou com avisos de vulnerabilidade.** Siga em frente, e não rode `npm audit fix --force`: ele troca a versão principal
  de bibliotecas do esqueleto, e o que ele traz pronto pode parar de funcionar.
- **O front abre, mas o login não responde.** A API não está no ar: rode `npm run dev` em outro terminal.
- **A API não sobe e diz que uma migration mudou.** Migration aplicada não se edita. Desfaça a mudança e escreva uma nova.
- **A versão nova deu errado no ar.** Conserte e publique outra: a versão anterior não sobe num banco que já recebeu uma migration mais nova.
- **Quer ensaiar o `npm start` com o banco do Neon?** No PowerShell, `$env:DATABASE_URL="a string de conexão"` e, em seguida, `npm start`. O aviso
  em inglês sobre `sslmode` não impede a API de subir.
- **Critérios falhou, e a mensagem diz que um arquivo não é o que está no IACASE.** Ou alguém o editou, ou o projeto mudou depois dele.
  Confira se o IACASE tem a versão certa e rode `npm run specs`.
- **Fronteiras falhou.** A mensagem traz a regra e os dois arquivos. A explicação de cada regra está em
  [`docs/nucleo.md`](docs/nucleo.md#as-fronteiras).
- **Vários arquivos de teste caem ao mesmo tempo.** Quase sempre é uma migration com erro. `npm test -- migrations` diz qual.

## Licença

O esqueleto tem a licença MIT, que está no arquivo [`LICENSE`](LICENSE). Você pode usar, mudar e publicar o seu projeto a partir
dele; só mantenha esse arquivo no repositório.
