# O núcleo

`packages/core` é o que todo módulo usa e ninguém reescreve: transação, permissão, auditoria, login e erros. Você não edita essa
pasta, mas precisa saber explicar o que ela faz, e as perguntas deste guia ajudam a conferir isso. As seções citadas são as do curso.

**Achou um defeito no núcleo?** Abra uma *issue* em [curso-les-esqueleto](https://github.com/ravarmes/curso-les-esqueleto/issues).
A correção troca a pasta `packages/core` inteira, e por isso uma mudança sua ali se perderia. O que você estende mora fora: os papéis em
`packages/contract/src/papeis.ts` e os erros em `packages/contract/src/problemas.ts`.

O núcleo saiu do projeto da [biblioteca](https://github.com/ravarmes/biblioteca-les). Um comentário como "ADR-0013 da biblioteca" se
refere às decisões de lá, em `docs/adr/`.

## O caminho de um pedido

Um `POST` que muda dados passa por aqui, nesta ordem:

1. **Middlewares** (`http/middleware.ts`): dão um número ao pedido (`X-Request-Id`), acham a sessão e conferem o token CSRF.
2. **Endpoint da fatia**: lê o corpo, valida com o esquema Zod do contrato e chama o mediador.
3. **Mediador** (`mediator/mediator.ts`), que cuida do resto:
   1. **autorização**: o papel de quem pede está em `allowedRoles`? A recusa é gravada na auditoria;
   2. **preparo** (`prepare`): pergunta a outros módulos, pela fachada, antes de abrir a transação;
   3. **transação**: abre, assume a role do módulo e chama o seu `handle`;
   4. **auditoria**: grava o que o `handle` declarou com `emit`, na mesma transação;
   5. **`COMMIT`**;
   6. **depois do `COMMIT`** (`afterCommit`): avisa os outros módulos.
4. **Endpoint** de novo: transforma o resultado em DTO e responde. Se algo falhou, o erro sai no formato do contrato.

## As partes

### Mediador · `mediator/mediator.ts` · Seção 2.7

Todo caso de uso passa por ele. O `handle` da sua fatia fica só com a regra: não abre transação, não confere papel e não grava
auditoria.

- *O que mudaria na sua fatia se cada endpoint abrisse a própria transação?*
- *Por que a autorização vem antes do preparo?*

### Unidade de trabalho · `db/unit-of-work.ts` · Seções 3.5 e 3.7

Abre a transação e, dentro dela, troca a identidade do banco pela role do módulo. Ou tudo o que o `handle` gravou fica, ou nada
fica. Quando a transação acaba, a role volta a ser `app`, que não tem permissão nenhuma. Uma consulta feita fora do mediador é
recusada pelo banco.

- *A sua fatia grava em duas tabelas e a segunda gravação falha. O que fica no banco?*
- *O que acontece se o módulo A tentar ler uma tabela do módulo B?*

### Perguntar e avisar · `prepare` e `afterCommit` · Seções 3.4, 3.6 e 3.7

A pergunta a outro módulo é feita no `prepare`, para não segurar uma transação aberta enquanto o outro responde. O aviso sai no
`afterCommit`, porque avisar antes do `COMMIT` seria anunciar algo que ainda pode ser desfeito. Quem recebe o aviso precisa aceitar a
repetição sem fazer o trabalho duas vezes.

Um caso de uso que pergunta a outro módulo fica assim:

```ts
export function criarInserirReservaHandler(salas: SalasFacade, repositorio: ReservaRepositoryFactory): UseCase<InserirReservaCommand, ReservaDto, ResumoDaSala> {
  return {
    name: "reservas.inserir-reserva",
    scope: RESERVAS_SCOPE,
    allowedRoles: ["professor"],
    // Antes da transação. O que volta daqui chega ao handle em `prepared`.
    prepare: async ({ input }) => {
      const sala = await salas.buscarSala(input.salaId);
      if (!sala) throw new ProblemError("not-found", { detail: "Esta sala não existe." });
      return sala;
    },
    handle: async ({ input, principal, prepared: sala, trx, emit }) => {
      // Com `allowedRoles`, só chega aqui quem entrou: o `!` conta isso ao TypeScript.
      const reserva = Reserva.abrir({ ...input, professorId: principal!.userId, lugares: sala.lugares });
      await repositorio(trx).inserir(reserva.props);
      emit({ action: "reserva.aberta", resourceType: "reserva", resourceId: reserva.props.id });
      return paraReservaDto(reserva.props);
    },
  };
}
```

A fachada chega de fora. Em `apps/api-node/src/modulos.ts`, um módulo recebe a do outro, criada com o `db`:

```ts
export function registrarModulos({ app, mediator, db }: ContextoDosModulos): void {
  registrarSalasModule(app, mediator);
  registrarReservasModule(app, mediator, criarSalasFacadeEmProcesso(db));
}
```

Se a pergunta for feita dentro do `handle`, o núcleo recusa: ela abriria uma transação dentro da outra.

**E quando o módulo que responde também precisa avisar?** As reservas perguntam às salas, e as salas avisam as reservas quando uma sala fecha. Se um módulo
importasse o outro nos dois sentidos, `npm run deps:check` acusaria um ciclo. Quem avisa declara, no `publico/` dele, a interface do que conta; o outro a cumpre:

```ts
// Em salas/publico: o que as salas contam, sem saber a quem.
export interface AvisosDeSalas {
  salaFechada(aviso: SalaFechada): Promise<void>;
}

// No handle de fechar-sala, que recebeu `avisos: AvisosDeSalas`:
afterCommit(() => avisos.salaFechada({ salaId: input.salaId, aPartirDe: input.data }));

// Em modulos.ts, que conhece os dois:
registrarSalasModule(app, mediator, criarAvisosDeSalasEmReservas(mediator));
registrarReservasModule(app, mediator, criarSalasFacadeEmProcesso(db));
```

`criarAvisosDeSalasEmReservas` fica no `publico/` das reservas e executa, pelo mediador, um caso de uso delas. Assim, só as reservas importam as salas.

- *Por que o evento sai depois do `COMMIT`, e não antes?*
- *O módulo avisado falhou. O que acontece com o que já foi gravado?*

### Auditoria · `audit/audit.ts` · Seção 3.7

`emit` declara o que aconteceu, e o mediador grava em `auditoria.eventos` na mesma transação: não existe dado mudado sem registro, nem
registro de algo que não aconteceu.

O seu sistema tem uma tela com quem mudou o quê? O módulo dela (`Historico`, por exemplo) lê essa tabela, e a migration dele dá a
permissão: `GRANT SELECT ON auditoria.eventos TO mod_historico`. Um módulo só, e só para ler; o teste das migrations confere.

- *Por que a auditoria fica na mesma transação, e o aviso a outro módulo, não?*

### Erros · `http/problems.ts` · Seções 2.8 e 4.8

`throw new ProblemError("codigo")` vira uma resposta no formato da RFC 9457, com o status do catálogo e o tipo `/problems/codigo`. Um
erro inesperado vira `500` sem revelar a causa: o cliente recebe o `requestId`, e o motivo fica no log da API.

O status diz de quem é o problema: `400`, o pedido está malfeito; `403`, a pessoa não pode; `404`, o registro não existe; `409`, o
pedido está certo, mas uma regra `RN-nn` o recusa no estado atual.

- *Em que arquivos você mexe para criar um erro novo, e em que ordem?*
- *Por que a resposta de um erro 500 não diz a causa?*

### Conexão e migrations · `db/database.ts` e `db/migrator/` · Seção 3.5

Na sua máquina, o banco é um PostgreSQL em memória (PGlite). No ar, é o PostgreSQL de `DATABASE_URL`. As migrations rodam ao subir, em
ordem, e cada uma fica registrada com um checksum. Se um arquivo aplicado mudar, a API se recusa a subir.

- *Por que não se edita uma migration aplicada?*
- *Como o seu projeto muda uma coluna que já está no ar?*

### Login e sessão · `auth/` e `http/middleware.ts`

A senha é guardada com `scrypt` e sal, nunca em texto. O login cria uma sessão no banco, que vale 12 horas. O navegador guarda o número
dela num cookie que o JavaScript não lê. Como o navegador manda o cookie sozinho, toda operação que muda dados exige também o token
CSRF, que só o seu front conhece.

- *Para que serve o token CSRF, se já existe o cookie de sessão?*
- *Por que o login responde a mesma frase para e-mail que não existe e para senha errada?*

### Identificadores e páginas · `ids.ts` e `cursor.ts`

Os ids são UUIDv7, que crescem com o tempo, então ordenar por id é ordenar por criação. A lista longa vem em páginas: a resposta traz
os `itens` e um cursor, `nextCursor`, e a página seguinte começa depois dele. O `toPage` a monta, o `paginaDe` a descreve no contrato, e o
`todasAsPaginas` do front as junta.

- *Na lista paginada por cursor, o que acontece se alguém cadastrar um item enquanto você passa de página?*

### Busca por texto · `search.ts`

Quem procura "fabio" quer achar "Fábio". No repositório, `.where(containsText("nome", termo))` ignora acento, maiúscula e os sinais de um CPF, e aceita as
palavras em qualquer ordem. No repositório em memória, compare com `forSearch` dos dois lados. A *Lista com busca* do front já faz o mesmo.

- *Por que o teste com o repositório em memória não basta para esta busca?*

### Dublês · `testing/fakes.ts` · Seções 4.6 e 4.7

`createTestApi()` monta uma API com sessão, mediador e auditoria em memória. O teste da fatia vai da rota ao repositório sem banco e roda
em milissegundos. O repositório em memória é seu, no módulo. `createTestApi(null)` é o pedido de quem não entrou, e
`createTestApi(aPrincipal({ role: "…" }))`, o de quem entrou com outro papel.

- *O que o teste com o repositório em memória não prova? Que teste prova?*

## Contas

O `userId` que o caso de uso recebe é o id da conta. A tabela do seu domínio que representa a pessoa (o cliente, o aluno) guarda esse id
numa coluna, **sem** chave estrangeira, como em toda referência entre módulos. É assim que "o cliente só vê os próprios pedidos":
o caso de uso compara o `userId` com o dono do registro.

Se o seu sistema tem tela de cadastro, ela é uma fatia do seu módulo. Chame `criarConta` no `prepare`, antes da transação, grave a
pessoa no `handle` e chame `removerConta` no `compensate`, que só roda se o resto falhar. As duas funções pedem o `db`, que
`apps/api-node/src/modulos.ts` entrega ao registrar o módulo.

## As fronteiras

`npm run deps:check` confere estas regras a cada `verificar` (Seções 2.6 e 3.9). Elas estão em `.dependency-cruiser.cjs`.

| Regra | O que ela impede | O que fazer |
|---|---|---|
| `modulo-so-pelo-publico` | um módulo importar o interior de outro | pedir pela fachada, em `publico/` |
| `dominio-puro` | o domínio importar HTTP, SQL, fatia ou infraestrutura | receber o valor pronto, ou declarar uma interface no domínio |
| `fatia-nao-importa-infraestrutura` | a fatia escolher o repositório | recebê-lo como parâmetro; quem escolhe é o `module.ts` |
| `fatia-nao-importa-fatia` | uma fatia usar o código de outra | mover o que é das duas para o domínio ou para `fatias/compartilhado.ts` |
| `nucleo-nao-conhece-modulos` | o núcleo e o contrato dependerem de um módulo | mover o código para o módulo |
| `pacotes-nao-conhecem-apps` | um pacote importar a API ou o front | inverter a dependência |
| `api-usa-modulo-pela-porta` | a API importar o interior de um módulo | usar o `module.ts` ou o `publico/` |
| `front-nao-importa-backend` | o front importar o servidor | chamar a API, com os tipos de `packages/contract` |
| `producao-nao-importa-teste` | código do sistema usar dublê | mover o que é dos dois para fora do teste |
| `sem-ciclos` | dois arquivos que dependem um do outro | separar a parte comum num terceiro |

## O que o núcleo não faz

Saber o limite também faz parte de conhecer o núcleo.

- **A fronteira do banco protege de erro de código, e não de quem tem a senha.** A conexão entra como dona das tabelas e só então assume a
  role `app`. Quem tiver a string de conexão pode tudo.
- **O login não limita tentativas.** Um sistema de verdade bloquearia, ou atrasaria, quem erra a senha muitas vezes.
- **O aviso do `afterCommit` pode se perder.** Se o processo cair logo depois do `COMMIT`, o outro módulo não fica sabendo. A solução usual é
  gravar o aviso numa tabela, na mesma transação, e enviá-lo depois (o padrão *outbox*). No seu projeto, se a perda faz diferença para quem usa,
  tenha um caso de uso que refaça o aviso, como o "separar de novo as peças da ordem".
- **Não há recuperação de senha nem confirmação de e-mail.**
