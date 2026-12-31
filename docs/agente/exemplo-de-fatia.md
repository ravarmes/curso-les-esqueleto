# Uma fatia inteira, para copiar o jeito

<!-- Gerado por node ferramentas/exemplo-de-fatia.mjs, do módulo de exemplo. Não edite. -->

É o caso de uso *Catalogar obra*, do módulo de exemplo do esqueleto. O módulo sai do projeto na atividade 07, e o código dele fica guardado aqui. Leia só a
parte da sua tarefa. Copie o jeito, e não os nomes: `Obra`, `acervo` e a `spec 001` são do exemplo.

| Parte | O que olhar |
|---|---|
| [O domínio](#o-domínio) | O construtor é privado, `catalogar` confere as regras, e o objeto de valor recusa o que não serve. |
| [A fatia](#a-fatia) | O teste vai da rota ao repositório em memória. O handler não conhece HTTP, e o endpoint não conhece regra. |
| [O banco](#o-banco) | O teste de integração confere só o que depende do banco: a ida e a volta, a unicidade e o que a role pode. |
| [O módulo por fora](#o-módulo-por-fora) | A fachada diz o que outro módulo pode perguntar, e o `module.ts` liga as fatias às rotas. |
| [A tela](#a-tela) | O teste confere o pedido que sai e cada recusa, com a API de mentira. |

## O domínio

### `packages/modules/acervo/dominio/obra.test.ts`

```ts
import { ProblemError } from "@projeto/core";
import { describe, expect, test } from "vitest";
import { type CatalogarObraInput, Isbn, Obra, TituloDaObra } from "./obra.ts";

const DDD: CatalogarObraInput = {
  titulo: "  Domain-Driven Design ",
  autores: [" Eric Evans"],
  assunto: "Arquitetura de Software ",
  isbn: " 978-0-321-12521-7 ",
};

/** Os campos que a regra recusou, para conferir o motivo e não só que houve erro. */
function camposRecusados(acao: () => unknown): string[] {
  try {
    acao();
  } catch (error) {
    if (error instanceof ProblemError) return (error.errors ?? []).map((e) => e.field);
    throw error;
  }
  return [];
}

describe("spec 001 · agregado Obra", () => {
  test("[1.1] nasce com os textos sem espaço nas pontas e o ISBN sem hífens", () => {
    const { props } = Obra.catalogar(DDD, new Date("2026-12-26T12:00:00Z"));
    expect(props.titulo.valor).toBe("Domain-Driven Design");
    expect(props.autores).toEqual(["Eric Evans"]);
    expect(props.assunto).toBe("Arquitetura de Software");
    expect(props.isbn?.valor).toBe("9780321125217");
    expect(props.criadoEm).toBe("2026-12-26T12:00:00.000Z");
  });

  test("[1.1] o ISBN é opcional, e o ISBN-10 com X vale", () => {
    expect(Obra.catalogar({ ...DDD, isbn: "  " }).props.isbn).toBeNull();
    expect(Obra.catalogar({ ...DDD, isbn: null }).props.isbn).toBeNull();
    expect(Isbn.de("0-8044-2957-x").valor).toBe("080442957X");
  });

  test("[1.2] recusa ISBN com dígito verificador errado ou tamanho errado", () => {
    for (const isbn of ["978-0-321-12521-0", "0306406159", "97803211252170", "978032112521"]) {
      expect(camposRecusados(() => Obra.catalogar({ ...DDD, isbn })), isbn).toEqual(["isbn"]);
    }
  });

  test("[1.2] os limites, um de cada lado: título com 200 e 201, autores com 0, 20 e 21", () => {
    expect(TituloDaObra.de("a".repeat(200)).valor).toHaveLength(200);
    expect(camposRecusados(() => TituloDaObra.de("a".repeat(201)))).toEqual(["titulo"]);
    expect(camposRecusados(() => TituloDaObra.de("   "))).toEqual(["titulo"]);
    const autores = (n: number) => () => Obra.catalogar({ ...DDD, autores: Array(n).fill("Autor") });
    expect(camposRecusados(autores(20))).toEqual([]);
    expect(camposRecusados(autores(21))).toEqual(["autores"]);
    expect(camposRecusados(autores(0))).toEqual(["autores"]);
    expect(camposRecusados(() => Obra.catalogar({ ...DDD, autores: ["Eric Evans", " "] }))).toEqual(["autores.1"]);
  });
});
```

### `packages/modules/acervo/dominio/obra.ts`

```ts
// O agregado Obra e os seus objetos de valor. Código puro: não conhece HTTP nem SQL.
// Isbn e TituloDaObra nascem válidos pela fábrica `de`; o construtor é privado, e o `brand` impede que o TypeScript
// troque um pelo outro.
import { newUuidV7, ProblemError } from "@projeto/core";

export interface ObraProps {
  readonly id: string;
  readonly titulo: TituloDaObra;
  readonly autores: readonly string[];
  readonly assunto: string;
  readonly isbn: Isbn | null;
  readonly criadoEm: string;
}

export interface CatalogarObraInput {
  readonly titulo: string;
  readonly autores: readonly string[];
  readonly assunto: string;
  readonly isbn?: string | null;
}

export class Obra {
  private constructor(readonly props: ObraProps) {}

  /** Cria uma obra nova. Todo dado passa pelas regras aqui, e não no handler. */
  static catalogar(input: CatalogarObraInput, agora: Date = new Date()): Obra {
    return new Obra({
      id: newUuidV7(),
      titulo: TituloDaObra.de(input.titulo),
      autores: normalizarAutores(input.autores),
      assunto: textoObrigatorio(input.assunto, "assunto", 120),
      isbn: input.isbn?.trim() ? Isbn.de(input.isbn) : null,
      criadoEm: agora.toISOString(),
    });
  }
}

/** Título da obra: sem espaços nas pontas, com 1 a 200 caracteres. */
export class TituloDaObra {
  private readonly brand = "TituloDaObra";

  private constructor(readonly valor: string) {}

  static de(bruto: string): TituloDaObra {
    return new TituloDaObra(textoObrigatorio(bruto, "titulo", 200));
  }
}

/** ISBN sem espaços nem hífens, com o dígito verificador do ISBN-10 ou do ISBN-13 conferido. */
export class Isbn {
  private readonly brand = "Isbn";

  private constructor(readonly valor: string) {}

  static de(bruto: string): Isbn {
    const limpo = bruto.replace(/[\s-]+/g, "").toUpperCase();
    if (!ehIsbn10(limpo) && !ehIsbn13(limpo)) {
      throw invalido("isbn", "ISBN deve ter 10 ou 13 dígitos e o dígito verificador certo");
    }
    return new Isbn(limpo);
  }

  ehIgualA(outro: Isbn): boolean {
    return outro.valor === this.valor;
  }
}

function ehIsbn10(limpo: string): boolean {
  if (!/^\d{9}[\dX]$/.test(limpo)) return false;
  const soma = [...limpo].reduce((total, ch, i) => total + (10 - i) * (ch === "X" ? 10 : Number(ch)), 0);
  return soma % 11 === 0;
}

function ehIsbn13(limpo: string): boolean {
  if (!/^\d{13}$/.test(limpo)) return false;
  const soma = [...limpo].reduce((total, ch, i) => total + Number(ch) * (i % 2 === 0 ? 1 : 3), 0);
  return soma % 10 === 0;
}

function normalizarAutores(autores: readonly string[]): string[] {
  if (autores.length === 0 || autores.length > 20) {
    throw invalido("autores", "informe entre 1 e 20 autores");
  }
  return autores.map((autor, i) => textoObrigatorio(autor, `autores.${i}`, 120));
}

function textoObrigatorio(bruto: string, campo: string, maximo: number): string {
  const texto = bruto.trim();
  if (texto === "") throw invalido(campo, "não pode ficar vazio");
  if (texto.length > maximo) throw invalido(campo, `deve ter no máximo ${maximo} caracteres`);
  return texto;
}

function invalido(field: string, message: string): ProblemError {
  return new ProblemError("validation-error", {
    detail: "Um ou mais campos enviados são inválidos.",
    errors: [{ field, message }],
  });
}
```

### `packages/modules/acervo/dominio/obra-repository.ts`

```ts
// A porta do repositório: o domínio diz do que precisa, e a infraestrutura implementa (Capítulo 2, Seção 2.9).
import type { ObraProps } from "./obra.ts";

export interface ObraRepository {
  /** Recusa com `isbn-ja-cadastrado` a segunda obra com o mesmo ISBN. */
  inserir(obra: ObraProps): Promise<void>;
  buscarPorId(obraId: string): Promise<ObraProps | null>;
}
```

## A fatia

### `packages/modules/acervo/fatias/catalogar-obra/catalogar-obra.test.ts`

```ts
import type { Principal } from "@projeto/contract";
import { aPrincipal, createTestApi } from "@projeto/core/testing";
import { describe, expect, test } from "vitest";
import { InMemoryObraRepository } from "../../infraestrutura/in-memory-obra-repository.ts";
import { registrarCatalogarObraEndpoint } from "./endpoint.ts";
import { criarCatalogarObraHandler } from "./handler.ts";

const DDD = { titulo: "Domain-Driven Design", autores: ["Eric Evans"], assunto: "Arquitetura", isbn: "978-0-321-12521-7" };

const ANA = aPrincipal({ role: "administrador" });

/** A fatia inteira, da rota ao repositório, sem banco: o repositório é o de memória. `montar(null)` é quem não entrou. */
function montar(principal: Principal | null = ANA) {
  const obras = new InMemoryObraRepository();
  const { app, mediator, audit } = createTestApi(principal);
  registrarCatalogarObraEndpoint(app, mediator, criarCatalogarObraHandler(() => obras));
  const catalogar = (corpo: unknown) =>
    app.request("/api/v1/acervo/obras", { method: "POST", body: JSON.stringify(corpo) });
  return { catalogar, obras, audit };
}

describe("spec 001 · catalogar-obra", () => {
  test("[1.1] cataloga, devolve 201 com o endereço da obra e registra quem fez", async () => {
    const { catalogar, obras, audit } = montar();
    const res = await catalogar(DDD);
    expect(res.status).toBe(201);
    const obra = (await res.json()) as { id: string; isbn: string };
    expect(obra).toMatchObject({ titulo: "Domain-Driven Design", isbn: "9780321125217" });
    expect(res.headers.get("location")).toBe(`/api/v1/acervo/obras/${obra.id}`);
    expect(await obras.buscarPorId(obra.id)).not.toBeNull();
    expect(audit.events).toEqual([
      expect.objectContaining({ action: "obra.catalogada", resourceId: obra.id, actorId: ANA.userId }),
    ]);
  });

  test("[1.2] ISBN inválido, campo que falta e campo que o contrato não declara são 400, e nada é gravado", async () => {
    const { catalogar, obras } = montar();
    const casos = [
      { corpo: { ...DDD, isbn: "978-0-321-12521-0" }, campo: "isbn" },
      { corpo: { ...DDD, autores: [] }, campo: "autores" },
      { corpo: { ...DDD, preco: 10 }, campo: "preco" },
    ];
    for (const { corpo, campo } of casos) {
      const res = await catalogar(corpo);
      expect(res.status, campo).toBe(400);
      expect(await res.json()).toMatchObject({ type: "/problems/validation-error", errors: [{ field: campo }] });
    }
    expect(obras.quantidade).toBe(0);
  });

  test("[1.3] o mesmo ISBN, escrito de outro jeito, é 409; duas obras sem ISBN podem", async () => {
    const { catalogar } = montar();
    await catalogar(DDD);
    const repetida = await catalogar({ ...DDD, titulo: "Outra edição", isbn: "9780321125217" });
    expect(repetida.status).toBe(409);
    expect(await repetida.json()).toMatchObject({ type: "/problems/isbn-ja-cadastrado" });
    expect((await catalogar({ ...DDD, isbn: null })).status).toBe(201);
    expect((await catalogar({ ...DDD, isbn: null })).status).toBe(201);
  });

  test("[1.4] quem não é administrador recebe 403, e a tentativa fica na auditoria", async () => {
    const { catalogar, obras, audit } = montar(aPrincipal({ role: "usuario" }));
    const res = await catalogar(DDD);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ type: "/problems/forbidden" });
    expect(obras.quantidade).toBe(0);
    expect(audit.events).toEqual([expect.objectContaining({ action: "authz.denied", result: "negado" })]);
  });

  test("quem não entrou recebe 401", async () => {
    expect((await montar(null).catalogar(DDD)).status).toBe(401);
  });
});
```

### `packages/modules/acervo/fatias/catalogar-obra/handler.ts`

```ts
// Caso de uso acervo.catalogar-obra (spec 001, UC01).
import type { UseCase } from "@projeto/core";
import { type CatalogarObraInput, Obra, type ObraProps } from "../../dominio/obra.ts";
import { ACERVO_SCOPE, type ObraRepositoryFactory } from "../compartilhado.ts";

export type CatalogarObraCommand = CatalogarObraInput;

export function criarCatalogarObraHandler(repositoryFor: ObraRepositoryFactory): UseCase<CatalogarObraCommand, ObraProps> {
  return {
    name: "acervo.catalogar-obra",
    scope: ACERVO_SCOPE,
    allowedRoles: ["administrador"],
    handle: async ({ input, trx, emit }) => {
      const { props: obra } = Obra.catalogar(input);
      await repositoryFor(trx).inserir(obra);
      emit({
        action: "obra.catalogada",
        resourceType: "obra",
        resourceId: obra.id,
        changes: { titulo: obra.titulo.valor, isbn: obra.isbn?.valor ?? null },
      });
      return obra;
    },
  };
}
```

### `packages/modules/acervo/fatias/catalogar-obra/endpoint.ts`

```ts
// POST /api/v1/acervo/obras (operationId catalogarObra).
import { CatalogarObraRequestSchema } from "@projeto/contract";
import { type ApiRouter, type Mediator, parseInput, principalOf, readJsonBody, type UseCase } from "@projeto/core";
import type { ObraProps } from "../../dominio/obra.ts";
import { paraObraDto } from "../compartilhado.ts";
import type { CatalogarObraCommand } from "./handler.ts";

export function registrarCatalogarObraEndpoint(
  app: ApiRouter,
  mediator: Mediator,
  handler: UseCase<CatalogarObraCommand, ObraProps>,
): void {
  app.post("/api/v1/acervo/obras", async (c) => {
    const body = parseInput(CatalogarObraRequestSchema, await readJsonBody(c));
    const obra = await mediator.send(handler, body, { principal: principalOf(c), requestId: c.get("requestId") });
    return c.json(paraObraDto(obra), 201, { Location: `/api/v1/acervo/obras/${obra.id}` });
  });
}
```

### `packages/modules/acervo/fatias/compartilhado.ts`

```ts
// O que as fatias do módulo têm em comum: a role e o schema, o repositório que recebem e a tradução para o contrato.
import type { ObraDto } from "@projeto/contract";
import type { ModuleScope } from "@projeto/core";
import type { Kysely } from "kysely";
import type { ObraProps } from "../dominio/obra.ts";
import type { ObraRepository } from "../dominio/obra-repository.ts";

export const ACERVO_SCOPE: ModuleScope = { role: "mod_acervo", searchPath: "acervo" };

/** Cria o repositório dentro da transação do caso de uso. Quem escolhe a implementação é o module.ts. */
export type ObraRepositoryFactory = (trx: Kysely<unknown>) => ObraRepository;

export function paraObraDto(obra: ObraProps): ObraDto {
  return {
    id: obra.id,
    titulo: obra.titulo.valor,
    autores: [...obra.autores],
    assunto: obra.assunto,
    isbn: obra.isbn?.valor ?? null,
    criadoEm: obra.criadoEm,
  };
}
```

## O banco

### `packages/modules/acervo/infraestrutura/acervo.integration.test.ts`

```ts
// O que só o banco responde: a restrição de unicidade, o que a role pode e o caminho de ida e volta dos dados.
import { resolve } from "node:path";
import { type ManagedDatabase, openMigratedDatabase, runInUnitOfWork } from "@projeto/core";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { Obra } from "../dominio/obra.ts";
import { ACERVO_SCOPE } from "../fatias/compartilhado.ts";
import { criarAcervoFacadeEmProcesso } from "../publico/index.ts";
import { KyselyObraRepository } from "./kysely-obra-repository.ts";

const nova = (titulo: string, isbn: string | null) =>
  Obra.catalogar({ titulo, autores: ["Eric Evans", "Vaughn Vernon"], assunto: "Arquitetura", isbn }).props;

describe("spec 001 · acervo no PostgreSQL", () => {
  let managed: ManagedDatabase;

  beforeAll(async () => {
    const migrationsDir = resolve(import.meta.dirname, "../../../../contracts/db/migrations");
    managed = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir });
  });
  afterAll(() => managed?.close());

  const inserir = (obra: ReturnType<typeof nova>) =>
    runInUnitOfWork(managed.db, ACERVO_SCOPE, (trx) => new KyselyObraRepository(trx).inserir(obra));

  test("[1.1] [2.1] a obra volta do banco igual à que foi gravada", async () => {
    const obra = nova("Domain-Driven Design", "978-0-321-12521-7");
    await inserir(obra);
    const lida = await runInUnitOfWork(managed.db, ACERVO_SCOPE, (trx) => new KyselyObraRepository(trx).buscarPorId(obra.id));
    expect(lida).toEqual(obra);
  });

  test("[1.3] dois cadastros simultâneos do mesmo ISBN: um entra, o outro é 409", async () => {
    const isbn = "978-0-13-449416-6";
    const resultados = await Promise.allSettled([inserir(nova("Primeira", isbn)), inserir(nova("Segunda", isbn))]);
    expect(resultados.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    const recusada = resultados.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(recusada.reason).toMatchObject({ code: "isbn-ja-cadastrado" });
  });

  test("a role do Acervo não lê as contas do login nem apaga obra", async () => {
    const comoAcervo = (consulta: ReturnType<typeof sql>) =>
      runInUnitOfWork(managed.db, ACERVO_SCOPE, (trx) => consulta.execute(trx));
    await expect(comoAcervo(sql`SELECT * FROM auth.accounts`)).rejects.toThrow(/permission denied/);
    await expect(comoAcervo(sql`DELETE FROM acervo.obras`)).rejects.toThrow(/permission denied/);
  });

  test("a fachada devolve só o resumo que outro módulo pode ver, e null quando a obra não existe", async () => {
    const obra = nova("Implementing Domain-Driven Design", "9780321834577");
    await inserir(obra);
    const acervo = criarAcervoFacadeEmProcesso(managed.db);
    expect(await acervo.buscarObra(obra.id)).toEqual({ id: obra.id, titulo: "Implementing Domain-Driven Design" });
    expect(await acervo.buscarObra("0193b2c0-0000-7000-8000-000000000099")).toBeNull();
  });
});
```

### `packages/modules/acervo/infraestrutura/kysely-obra-repository.ts`

```ts
// O repositório de verdade, no schema `acervo`, com a role `mod_acervo` que a transação já vestiu.
import { ProblemError, typed } from "@projeto/core";
import type { ColumnType, Kysely, Selectable } from "kysely";
import { Isbn, type ObraProps, TituloDaObra } from "../dominio/obra.ts";
import type { ObraRepository } from "../dominio/obra-repository.ts";

interface TabelaDeObras {
  id: string;
  titulo: string;
  /** `jsonb`: grava como texto JSON e volta como lista. */
  autores: ColumnType<string[], string>;
  assunto: string;
  isbn: string | null;
  /** Volta como `Date`. Para filtrar por data, compare com um `Date` também: `.where("criado_em", ">=", new Date(inicio))`. */
  criado_em: ColumnType<Date, string>;
}

interface BancoDoAcervo {
  "acervo.obras": TabelaDeObras;
}

/** O nome que o PostgreSQL dá ao `UNIQUE` da coluna. Uma tabela com duas restrições dá dois erros diferentes. */
const ISBN_UNICO = "obras_isbn_key";

export class KyselyObraRepository implements ObraRepository {
  readonly #db: Kysely<BancoDoAcervo>;

  constructor(trx: Kysely<unknown>) {
    this.#db = typed<BancoDoAcervo>(trx);
  }

  async inserir(obra: ObraProps): Promise<void> {
    try {
      await this.#db
        .insertInto("acervo.obras")
        .values({
          id: obra.id,
          titulo: obra.titulo.valor,
          autores: JSON.stringify(obra.autores),
          assunto: obra.assunto,
          isbn: obra.isbn?.valor ?? null,
          criado_em: obra.criadoEm,
        })
        .execute();
    } catch (error) {
      if ((error as { constraint?: string }).constraint === ISBN_UNICO) {
        throw new ProblemError("isbn-ja-cadastrado", { detail: `Já existe uma obra com o ISBN ${obra.isbn?.valor}.` });
      }
      throw error;
    }
  }

  async buscarPorId(obraId: string): Promise<ObraProps | null> {
    const linha = await this.#db.selectFrom("acervo.obras").selectAll().where("id", "=", obraId).executeTakeFirst();
    return linha ? paraObra(linha) : null;
  }
}

function paraObra(linha: Selectable<TabelaDeObras>): ObraProps {
  return {
    id: linha.id,
    titulo: TituloDaObra.de(linha.titulo),
    autores: linha.autores,
    assunto: linha.assunto,
    isbn: linha.isbn === null ? null : Isbn.de(linha.isbn),
    criadoEm: linha.criado_em.toISOString(),
  };
}
```

### `packages/modules/acervo/infraestrutura/in-memory-obra-repository.ts`

```ts
// O repositório de memória: os testes de fatia rodam com ele, sem banco e em milissegundos.
import { ProblemError } from "@projeto/core";
import type { ObraProps } from "../dominio/obra.ts";
import type { ObraRepository } from "../dominio/obra-repository.ts";

export class InMemoryObraRepository implements ObraRepository {
  readonly #obras = new Map<string, ObraProps>();

  get quantidade(): number {
    return this.#obras.size;
  }

  async inserir(obra: ObraProps): Promise<void> {
    const { isbn } = obra;
    if (isbn && [...this.#obras.values()].some((outra) => outra.isbn?.ehIgualA(isbn))) {
      throw new ProblemError("isbn-ja-cadastrado", { detail: `Já existe uma obra com o ISBN ${isbn.valor}.` });
    }
    this.#obras.set(obra.id, obra);
  }

  async buscarPorId(obraId: string): Promise<ObraProps | null> {
    return this.#obras.get(obraId) ?? null;
  }
}
```

## O módulo por fora

### `packages/modules/acervo/publico/index.ts`

```ts
// A fachada do Acervo: a única porta por onde outro módulo entra. Ela devolve um resumo, e não o agregado.
import { type AnyDatabase, runInUnitOfWork } from "@projeto/core";
import { ACERVO_SCOPE } from "../fatias/compartilhado.ts";
import { KyselyObraRepository } from "../infraestrutura/kysely-obra-repository.ts";

export interface ResumoDaObra {
  readonly id: string;
  readonly titulo: string;
}

export interface AcervoFacade {
  buscarObra(obraId: string): Promise<ResumoDaObra | null>;
}

/** Quem pergunta chama isto no preparo do caso de uso, antes da própria transação (Capítulo 3, Seção 3.6). */
export function criarAcervoFacadeEmProcesso(db: AnyDatabase): AcervoFacade {
  return {
    buscarObra: (obraId) =>
      runInUnitOfWork(
        db,
        ACERVO_SCOPE,
        async (trx) => {
          const obra = await new KyselyObraRepository(trx).buscarPorId(obraId);
          return obra ? { id: obra.id, titulo: obra.titulo.valor } : null;
        },
        { readOnly: true },
      ),
  };
}
```

### `packages/modules/acervo/module.ts`

```ts
// A composição do módulo: liga cada fatia à sua rota e escolhe o repositório de verdade.
import type { ApiRouter, Mediator } from "@projeto/core";
import { registrarCatalogarObraEndpoint } from "./fatias/catalogar-obra/endpoint.ts";
import { criarCatalogarObraHandler } from "./fatias/catalogar-obra/handler.ts";
import type { ObraRepositoryFactory } from "./fatias/compartilhado.ts";
import { registrarConsultarObraEndpoint } from "./fatias/consultar-obra/endpoint.ts";
import { criarConsultarObraHandler } from "./fatias/consultar-obra/handler.ts";
import { KyselyObraRepository } from "./infraestrutura/kysely-obra-repository.ts";
// [novo:fatia] importações: o comando acrescenta acima desta linha

const repositorioDeObras: ObraRepositoryFactory = (trx) => new KyselyObraRepository(trx);

export function registrarAcervoModule(app: ApiRouter, mediator: Mediator): void {
  registrarCatalogarObraEndpoint(app, mediator, criarCatalogarObraHandler(repositorioDeObras));
  registrarConsultarObraEndpoint(app, mediator, criarConsultarObraHandler(repositorioDeObras));
  // [novo:fatia] registros: o comando acrescenta acima desta linha
}
```

## A tela

### `apps/web/src/api/acervo.ts`

```ts
import type { CatalogarObraRequest, ObraDto } from "@projeto/contract";
import { chamarApi, faltou } from "./http.ts";

export function catalogarObra(obra: CatalogarObraRequest): Promise<ObraDto> {
  return chamarApi("POST", "/api/v1/acervo/obras", obra);
}

export async function consultarObra(obraId: string): Promise<ObraDto> {
  if (obraId === "") throw faltou("obraId", "informe o identificador");
  return chamarApi("GET", `/api/v1/acervo/obras/${encodeURIComponent(obraId)}`);
}
```

### `apps/web/src/paginas/Acervo.test.tsx`

```tsx
// @vitest-environment jsdom
// O que a pessoa vê em cada critério da spec 001. A regra é conferida no domínio e na fatia; aqui, só o que a tela mostra.
import type { ObraDto, Principal } from "@projeto/contract";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { apiDeMentira } from "../testing/api.ts";
import { Acervo } from "./Acervo.tsx";

const OBRAS = "/api/v1/acervo/obras";
const ID = "0f6c1d52-3a39-4f0e-8a57-5d1d0c3b9e11";
const OUTRO_ID = "7b1f0a94-52c3-4d0b-9c1e-2f6a8d4e5b60";
const OBRA: ObraDto = {
  id: ID,
  titulo: "Domain-Driven Design",
  autores: ["Eric Evans"],
  assunto: "Engenharia de software",
  isbn: "9780321125217",
  criadoEm: "2026-12-28T12:00:00.000Z",
};
const pessoa = (role: Principal["role"]): Principal => ({ userId: ID, role, displayName: "Rita Campos", email: "rita@exemplo.br" });

async function catalogar(isbn: string) {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText("Título"), "Domain-Driven Design");
  await usuario.type(screen.getByLabelText("Autores"), "Eric Evans");
  await usuario.type(screen.getByLabelText("Assunto"), "Engenharia de software");
  if (isbn) await usuario.type(screen.getByLabelText("ISBN (opcional)"), isbn);
  await usuario.click(screen.getByRole("button", { name: "Catalogar" }));
}
async function consultar(id: string) {
  const usuario = userEvent.setup();
  await usuario.clear(screen.getByLabelText("Identificador"));
  await usuario.type(screen.getByLabelText("Identificador"), id);
  await usuario.click(screen.getByRole("button", { name: "Consultar" }));
}
/** O campo com a mensagem que o leitor de tela lê junto com ele. Uma mensagem solta na página não serve. */
const campoComErro = (rotulo: string, mensagem: RegExp) => screen.findByRole("textbox", { name: rotulo, description: mensagem });

describe("spec 001 · a tela do Acervo", () => {
  test("[1.1] o administrador cataloga e vê os dados da obra que foi gravada", async () => {
    const api = apiDeMentira();
    api.responde<ObraDto>("POST", OBRAS, OBRA, 201);
    render(<Acervo principal={pessoa("administrador")} />);
    // O leitor de tela só anuncia o que entra numa região que já estava na página.
    const resultado = screen.getByRole("status");
    await catalogar(" 978-0-321-12521-7 ");
    expect(await within(resultado).findByText("9780321125217")).toBeTruthy();
    expect(screen.getByLabelText("Identificador")).toHaveProperty("value", ID);
    expect(api.pedidos).toEqual([
      {
        metodo: "POST",
        caminho: OBRAS,
        corpo: { titulo: "Domain-Driven Design", autores: ["Eric Evans"], assunto: "Engenharia de software", isbn: "978-0-321-12521-7" },
      },
    ]);
    expect(screen.getByLabelText("Título")).toHaveProperty("value", "");
  });

  test("[1.2] o dado fora das regras é apontado no campo dele, e nada do que foi digitado se perde", async () => {
    apiDeMentira().recusa("POST", OBRAS, "validation-error", { errors: [{ field: "isbn", message: "o dígito verificador não confere" }] });
    render(<Acervo principal={pessoa("administrador")} />);
    await catalogar("9780321125218");
    expect(document.activeElement).toBe(await campoComErro("ISBN (opcional)", /o dígito verificador não confere/));
    expect(screen.getByLabelText("Título")).toHaveProperty("value", "Domain-Driven Design");
  });

  test("[1.3] o ISBN repetido aparece no campo do ISBN, com a mensagem da API", async () => {
    apiDeMentira().recusa("POST", OBRAS, "isbn-ja-cadastrado", { detail: "Já existe uma obra com este ISBN." });
    render(<Acervo principal={pessoa("administrador")} />);
    await catalogar("9780321125217");
    expect(await campoComErro("ISBN (opcional)", /Já existe uma obra com este ISBN/)).toBeTruthy();
  });

  test("a recusa que não é de um campo aparece logo acima do botão e recebe o foco, para não ficar fora da vista", async () => {
    apiDeMentira().recusa("POST", OBRAS, "service-unavailable", { detail: "O catálogo nacional não respondeu." });
    render(<Acervo principal={pessoa("administrador")} />);
    await catalogar("9780321125217");
    const aviso = await screen.findByRole("alert");
    expect(aviso.textContent).toBe("O catálogo nacional não respondeu.");
    expect(document.activeElement).toBe(aviso);
    expect(aviso.nextElementSibling).toBe(screen.getByRole("button", { name: "Catalogar" }));
  });

  test("[1.4] quem não é administrador não vê o formulário, e a tela diz a quem pedir", () => {
    apiDeMentira();
    render(<Acervo principal={pessoa("usuario")} />);
    expect(screen.queryByRole("button", { name: "Catalogar" })).toBeNull();
    expect(screen.getByText(/Só o administrador cataloga/)).toBeTruthy();
  });

  test("[2.1] qualquer pessoa que entrou consulta e vê o título, os autores, o assunto e o ISBN", async () => {
    apiDeMentira().responde<ObraDto>("GET", `${OBRAS}/${ID}`, OBRA);
    render(<Acervo principal={pessoa("usuario")} />);
    await consultar(ID);
    const resultado = within(screen.getByRole("status"));
    for (const texto of ["Domain-Driven Design", "Eric Evans", "Engenharia de software", "9780321125217"]) {
      expect(await resultado.findByText(texto)).toBeTruthy();
    }
  });

  test("consultar com o campo em branco pede o identificador, sem chamar a API: o endereço vazio seria o de outra rota", async () => {
    const api = apiDeMentira();
    render(<Acervo principal={pessoa("usuario")} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Consultar" }));
    expect(await campoComErro("Identificador", /informe o identificador/)).toBeTruthy();
    expect(api.pedidos).toEqual([]);
  });

  test("[2.2] a obra que não existe é avisada no campo do identificador, sem deixar na tela a consulta anterior", async () => {
    const api = apiDeMentira();
    api.responde<ObraDto>("GET", `${OBRAS}/${ID}`, OBRA);
    render(<Acervo principal={pessoa("usuario")} />);
    await consultar(ID);
    await within(screen.getByRole("status")).findByText("Eric Evans");
    api.recusa("GET", `${OBRAS}/${OUTRO_ID}`, "not-found", { detail: "Obra não encontrada." });
    await consultar(OUTRO_ID);
    expect(await campoComErro("Identificador", /Obra não encontrada/)).toBeTruthy();
    expect(screen.queryByText("Eric Evans")).toBeNull();
  });
});
```

### `apps/web/src/paginas/Acervo.tsx`

```tsx
// A tela do exemplo (spec 001): catalogar e consultar, com cada recusa da API no lugar dela.
import type { ObraDto, Principal } from "@projeto/contract";
import { type FormEvent, useState } from "react";
import { catalogarObra, consultarObra } from "../api/acervo.ts";
import { Aviso } from "../componentes/Aviso.tsx";
import { Campo } from "../componentes/Campo.tsx";
import { useEnvio } from "../componentes/useEnvio.ts";
import { dataEHora } from "../datas.ts";

export function Acervo({ principal }: { principal: Principal }) {
  const [catalogada, setCatalogada] = useState<ObraDto | null>(null);
  const [obra, setObra] = useState<ObraDto | null>(null);

  function aoCatalogar(nova: ObraDto) {
    setCatalogada(nova);
    setObra(nova);
  }

  return (
    <>
      <h1>Acervo</h1>
      <div className="colunas">
        {principal.role === "administrador" ? (
          <Catalogar aoCatalogar={aoCatalogar} />
        ) : (
          <p className="cartao">Só o administrador cataloga. Peça a ele o identificador da obra para consultar.</p>
        )}
        <section className="cartao">
          <h2>Consultar uma obra</h2>
          {/* A chave recomeça a consulta a cada obra catalogada, já com o identificador dela no campo. */}
          <Consultar key={catalogada?.id} obraId={catalogada?.id} aoConsultar={setObra} />
          {/* Fora do que a chave recomeça: o leitor de tela só anuncia o que entra numa região que já estava na página. */}
          <div role="status">{obra && <Dados obra={obra} />}</div>
        </section>
      </div>
    </>
  );
}

function Catalogar({ aoCatalogar }: { aoCatalogar: (obra: ObraDto) => void }) {
  const { enviando, falha, enviar } = useEnvio(["titulo", "autores", "assunto", "isbn"], { "isbn-ja-cadastrado": "isbn" });

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const dados = new FormData(formulario);
    const texto = (campo: string) => String(dados.get(campo)).trim();
    void enviar(async () => {
      aoCatalogar(
        await catalogarObra({
          titulo: texto("titulo"),
          autores: texto("autores").split("\n").map((autor) => autor.trim()).filter((autor) => autor !== ""),
          assunto: texto("assunto"),
          isbn: texto("isbn") || null,
        }),
      );
      formulario.reset();
    });
  }

  return (
    <form className="cartao" onSubmit={aoEnviar} noValidate>
      <h2>Catalogar uma obra</h2>
      <Campo rotulo="Título" name="titulo" erro={falha.campos["titulo"]} />
      <Campo rotulo="Autores" name="autores" linhas={2} dica="Um por linha." erro={falha.campos["autores"]} />
      <Campo rotulo="Assunto" name="assunto" erro={falha.campos["assunto"]} />
      <Campo rotulo="ISBN (opcional)" name="isbn" dica="Com ou sem hífens." erro={falha.campos["isbn"]} />
      <Aviso texto={falha.geral} />
      <button type="submit" disabled={enviando}>
        {enviando ? "Catalogando…" : "Catalogar"}
      </button>
    </form>
  );
}

function Consultar({ obraId, aoConsultar }: { obraId: string | undefined; aoConsultar: (obra: ObraDto | null) => void }) {
  const { enviando, falha, enviar } = useEnvio(["obraId"], { "not-found": "obraId" });

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const procurada = String(new FormData(evento.currentTarget).get("obraId")).trim();
    void enviar(async () => {
      aoConsultar(null);
      aoConsultar(await consultarObra(procurada));
    });
  }

  return (
    <form onSubmit={aoEnviar} noValidate>
      <Campo rotulo="Identificador" name="obraId" defaultValue={obraId} erro={falha.campos["obraId"]} />
      <Aviso texto={falha.geral} />
      <button type="submit" className="secundario" disabled={enviando}>
        {enviando ? "Consultando…" : "Consultar"}
      </button>
    </form>
  );
}

function Dados({ obra }: { obra: ObraDto }) {
  return (
    <dl>
      <dt>Título</dt>
      <dd>{obra.titulo}</dd>
      <dt>Autores</dt>
      <dd>{obra.autores.join(", ")}</dd>
      <dt>Assunto</dt>
      <dd>{obra.assunto}</dd>
      <dt>ISBN</dt>
      <dd>{obra.isbn ?? "não informado"}</dd>
      <dt>Catalogada em</dt>
      <dd>{dataEHora(obra.criadoEm)}</dd>
    </dl>
  );
}
```
