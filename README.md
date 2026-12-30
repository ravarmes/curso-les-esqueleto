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
o projeto do VargasCode CASE em `docs/case/` e rodar `npm run specs`, nas atividades 01 e 02.

Sem Node na máquina? No GitHub, use **Code › Codespaces › Create codespace**. O ambiente abre no navegador já pronto, e os
comandos são os mesmos.

## Os documentos que saem do CASE

Você escreve uma vez, no VargasCode CASE, e o `npm run specs` leva para cá o que as pessoas e o agente de IA leem:

| No CASE | Aqui |
|---|---|
| Documento de Requisitos | `docs/requisitos/requisitos.md` |
| Modelo de Domínio | `docs/dominio.md` |
| Diagrama de Classes | `docs/analise/classes.md` |
| Casos de Uso | um `spec.md` por contexto, em `specs/` |
| Visão geral, contextos e linguagem ubíqua | a visão, os módulos e o glossário do `AGENTS.md` |

O modelo do banco não vem do CASE: o `npm run banco` o escreve em `docs/analise/banco.md`, a partir das migrations. Nele se vê qual `id` é
chave estrangeira e qual é só uma coluna, porque é de outro módulo.

Nenhum dos que vêm do CASE se edita à mão: o `npm run verificar` recusa o que estiver diferente do CASE. O que ainda falta no CASE aparece neles
como falta, com o número da atividade. Se a marca do topo de um deles sumir, o comando entende que o arquivo é seu: não escreve por cima,
e o `npm run verificar` passa a avisar.

## Os comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | sobe a API em <http://localhost:3000>. Mudou o código? Pare com Ctrl+C e rode de novo |
| `npm run dev:web` | sobe o front em <http://localhost:5173> |
| `npm test` · `npm run test:watch` | roda os testes uma vez · a cada mudança |
| `npm test -- <parte do nome>` | só os arquivos com esse nome, como `npm test -- migrations` |
| `npm run verificar` | testes, tipos, fronteiras, contrato e critérios, com uma tabela para colar no pull request |
| `npm run specs` | do Backup JSON do VargasCode CASE, em `docs/case/`, escreve as specs, os requisitos, o domínio, as classes e a parte do `AGENTS.md` que descreve o sistema |
| `npm run banco` | das migrations, escreve o modelo do banco em `docs/analise/banco.md`. Rode depois de criar ou mudar uma |
| `npm run typecheck` · `npm run deps:check` · `npm run contract:lint` · `npm run criterios` | uma conferência por vez |
| `npm run novo:modulo -- <modulo>` | cria o módulo de um contexto, com a role e o schema dele no banco |
| `npm run novo:fatia -- <modulo>/<caso-de-uso>` | cria a fatia de um caso de uso, com os critérios dele no teste e o primeiro falhando |
| `npm run remover:exemplo` | apaga o Acervo |
| `npm run agente -- <agente>` | instala os comandos do Spec Kit para o seu agente de IA |
| `npm run conta:criar` | cria uma conta no banco que está no ar |
| `npm run build` · `npm start` | compila e inicia como na hospedagem |

## Onde fica cada coisa

| Pasta | O que tem | Atividade |
|---|---|---|
| `docs/case/` | o projeto do VargasCode CASE, de onde saem as specs e os três documentos seguintes | 01 |
| `docs/requisitos/` | o Documento de Requisitos; o `requisitos.md` é gerado | 01 |
| `docs/dominio.md` | o modelo de domínio, gerado | 02 |
| `docs/analise/` | o `classes.md` e o `banco.md`, gerados, e os PDF e PNG que você quiser entregar | 03 a 05 e 07 |
| `docs/adr/` | as decisões de arquitetura; as quatro primeiras já estão lá | 06 |
| `contracts/` | o contrato da API (OpenAPI) e o do banco (SQL) | 07 |
| `specs/` | os casos de uso de cada contexto, com o plano e as tarefas | 04 e 08 |
| `packages/modules/` | os módulos: domínio, fatias e repositórios | 09 |
| `packages/contract/` | os esquemas do contrato em Zod, os papéis e os erros | 07 e 09 |
| `apps/web/` | o front | 10 |
| `apps/api-node/` | a API, que liga os módulos | 09 e 12 |
| `packages/core/` | o núcleo, que você usa e não edita: [`docs/nucleo.md`](docs/nucleo.md) | |

## O ciclo de uma fatia

1. **Contrato (07).** Os módulos e as tabelas de todos eles já existem: a atividade 07 os cria de uma vez. Antes de cada fatia, escreva
   a operação dela em `contracts/openapi/paths/circulacao.yaml`.
2. **Especificação (08).** O caso de uso escrito no VargasCode CASE é a especificação. Com o agente, na ordem:
   - *specify*: ele lê o caso de uso e pergunta o que falta. Responda no CASE, salve o Backup JSON em `docs/case/` e rode `npm run specs`;
   - *plan* e *tasks*: ele rascunha, e você lê, corrige e aprova cada arquivo antes do seguinte.
3. **Código (09).** `npm run novo:fatia -- circulacao/emprestar-exemplar` tira a rota do contrato, os critérios da spec e cria um teste
   que falha. Complete o primeiro critério, veja-o falhar, faça-o passar e repita com o próximo. Com o agente, o comando é o
   *implement*: ele para depois de cada teste, para você ler antes do código.
4. **Tela (10).** Em `apps/web/`, chamando a API por `src/api/`.
5. **Verificação (11).** Marque o caso de uso como `Implementada` na spec e rode `npm run verificar`. Critério sem teste, agora,
   é falha. Abra o pull request: o modelo dele já traz o que o colega confere.

**Que fatia vem primeiro?** A do caso de uso principal. Se ela depende de um cadastro que ainda não existe, como o de salas para
quem vai reservar uma, ponha os registros na migration ou em `dados-de-teste.ts` e deixe a tela do cadastro para depois. No ar, o que está em
`dados-de-teste.ts` não existe: faça as telas dos cadastros antes de entregar o sistema ao cliente.

<!-- [exemplo:inicio] -->
Quando a sua primeira fatia estiver verde, rode `npm run remover:exemplo`. Faça isso **antes da primeira implantação**.
<!-- [exemplo:fim] -->

## O agente de IA

O curso não depende de um agente. Todos leem as regras do `AGENTS.md`, e este comando instala os do Spec Kit para o seu:

```bash
npm run agente -- copilot
```

Troque `copilot` por `claude`, `gemini`, `codex` ou `cursor`. O comando usa o [uv](https://docs.astral.sh/uv/); se faltar,
ele diz como instalar. Faça o commit do que ele criar.

- **A equipe usa agentes diferentes?** Rode uma vez para cada um. Eles convivem.
- **Uma pessoa especificou e outra vai planejar?** Diga ao agente a pasta da spec, como `specs/002-circulacao`. A que está em uso fica
  anotada só na máquina de quem a criou.
- **Mudou de sistema?** Os comandos instalados chamam os scripts do sistema em que você rodou o `npm run agente`. Ao passar do
  Windows para o Codespaces, por exemplo, rode de novo lá.

## Pôr no ar (atividade 12)

A API serve o front compilado, então o sistema fica num endereço só. Este roteiro usa os planos gratuitos do
[Neon](https://neon.com), para o banco, e do [Render](https://render.com), para a API.

1. **Remova o exemplo**, se ainda não removeu, e confira o `npm run verificar`.
2. **Neon.** Crie um projeto e copie a string de conexão **direta**: no endereço dela não aparece `-pooler`. As migrations usam
   uma trava que a conexão agrupada não aceita.
3. **Render.** Crie um *Web Service* a partir do repositório, com estas configurações:

   | Campo | Valor |
   |---|---|
   | Build Command | `npm ci --include=dev && npm run build` |
   | Start Command | `npm start` |
   | Health Check Path | `/health/ready` |
   | Variável `DATABASE_URL` | a string de conexão do Neon |

   Ao subir, a API aplica as migrations que faltam.
4. **Primeira conta.** As contas de teste não existem no ar. Copie `.env.exemplo` para `.env`, ponha a mesma string de conexão e
   rode `npm run conta:criar` na sua máquina. O `.env` não vai para o Git. O comando só cria a conta: quem aplica as migrations é a
   API, ao subir.
5. **Confira.** Abra `https://<projeto>.onrender.com/health/ready`, entre no sistema e percorra o fluxo principal de cada fatia. O banco nasce
   vazio: o que ainda não tem tela de cadastro entra pelo *SQL Editor* do Neon.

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
- **Critérios falhou, e a mensagem diz que um arquivo não é o que está no CASE.** Ou alguém o editou, ou o Backup JSON é mais novo que ele.
  Confira se o CASE tem a versão certa, salve o Backup JSON em `docs/case/` e rode `npm run specs`.
- **Fronteiras falhou.** A mensagem traz a regra e os dois arquivos. A explicação de cada regra está em
  [`docs/nucleo.md`](docs/nucleo.md#as-fronteiras).
- **Vários arquivos de teste caem ao mesmo tempo.** Quase sempre é uma migration com erro. `npm test -- migrations` diz qual.

## Licença

O esqueleto tem a licença MIT, que está no arquivo [`LICENSE`](LICENSE). Você pode usar, mudar e publicar o seu projeto a partir
dele; só mantenha esse arquivo no repositório.
