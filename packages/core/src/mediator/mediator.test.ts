import type { Role } from "@projeto/contract";
import { describe, expect, test } from "vitest";
import { aPrincipal, createInMemoryMediator } from "../testing/fakes.ts";
import { Mediator, type UseCase } from "./mediator.ts";

const scope = { role: "mod_loja", searchPath: "loja" };
// Papéis de mentira: os de papeis.ts mudam em cada projeto, e o mediador só os compara.
const GERENTE = "gerente" as Role;
const CLIENTE = "cliente" as Role;
const ana = aPrincipal({ userId: "0193b2c0-0000-7000-8000-000000000001", role: GERENTE });

/** Mediador que anota cada unidade de trabalho e cada lote de auditoria. */
function mediadorEspiao() {
  const unidades: { role: string; readOnly: boolean }[] = [];
  const auditoria: unknown[] = [];
  const falhas: string[] = [];
  const mediator = new Mediator({
    runUnitOfWork: async (s, fn, options) => {
      unidades.push({ role: s.role, readOnly: options?.readOnly ?? false });
      return fn({} as never);
    },
    writeAudit: async (_trx, events) => {
      auditoria.push(...events);
    },
    onAfterCommitError: (useCase) => falhas.push(useCase),
  });
  return { mediator, unidades, auditoria, falhas };
}

describe("mediador", () => {
  test("preparo antes da transação, handler dentro, pós-commit depois", async () => {
    const { mediator, unidades } = mediadorEspiao();
    const ordem: string[] = [];
    const caso: UseCase<{ n: number }, number, number> = {
      name: "loja.somar",
      scope,
      readOnly: true,
      allowedRoles: [GERENTE],
      prepare: async ({ input, read }) => {
        ordem.push("preparo");
        return read({ role: "mod_estoque", searchPath: "estoque" }, async () => input.n * 2);
      },
      handle: async ({ input, prepared, afterCommit }) => {
        ordem.push("handler");
        afterCommit(() => ordem.push("pós-commit"));
        return input.n + prepared;
      },
    };
    expect(await mediator.send(caso, { n: 5 }, { principal: ana })).toBe(15);
    expect(ordem).toEqual(["preparo", "handler", "pós-commit"]);
    expect(unidades).toEqual([
      { role: "mod_estoque", readOnly: true },
      { role: "mod_loja", readOnly: true },
    ]);
  });

  test("sem ninguém logado é 401; com papel errado é 403, e a negação vai para a auditoria com a role do módulo", async () => {
    const { mediator, unidades, auditoria } = mediadorEspiao();
    const caso: UseCase<Record<string, never>, void> = {
      name: "loja.fechar",
      scope,
      allowedRoles: [GERENTE],
      handle: async () => {
        throw new Error("não devia chegar ao handler");
      },
    };
    await expect(mediator.send(caso, {})).rejects.toMatchObject({ code: "unauthenticated" });
    expect(auditoria).toEqual([]);

    const cliente = aPrincipal({ role: CLIENTE });
    await expect(mediator.send(caso, {}, { principal: cliente, requestId: "r-1" })).rejects.toMatchObject({ code: "forbidden" });
    expect(unidades).toEqual([{ role: "mod_loja", readOnly: false }]);
    expect(auditoria).toEqual([
      expect.objectContaining({ action: "authz.denied", resourceId: "loja.fechar", actorId: cliente.userId, result: "negado", requestId: "r-1" }),
    ]);
  });

  test("authorize decide pelo dado: cada um só vê o que é seu", async () => {
    const { mediator } = createInMemoryMediator();
    const caso: UseCase<{ donoId: string }, string> = {
      name: "loja.ver-pedido",
      scope,
      authorize: (input, principal) => input.donoId === principal.userId,
      handle: async () => "ok",
    };
    expect(await mediator.send(caso, { donoId: ana.userId }, { principal: ana })).toBe("ok");
    await expect(mediator.send(caso, { donoId: "outro" }, { principal: ana })).rejects.toMatchObject({ code: "forbidden" });
  });

  test("o evento emitido leva quem fez e o requestId; sem evento, nada é gravado", async () => {
    const { mediator, audit } = createInMemoryMediator();
    const caso: UseCase<{ emitir: boolean }, void> = {
      name: "loja.vender",
      scope,
      handle: async ({ input, emit }) => {
        if (input.emitir) emit({ action: "venda.registrada", resourceType: "venda", resourceId: "v-1" });
      },
    };
    await mediator.send(caso, { emitir: false }, { principal: ana });
    expect(audit.events).toEqual([]);
    await mediator.send(caso, { emitir: true }, { principal: ana, requestId: "r-2" });
    expect(audit.events).toEqual([
      { action: "venda.registrada", resourceType: "venda", resourceId: "v-1", actorId: ana.userId, actorRole: GERENTE, requestId: "r-2" },
    ]);
  });

  test("erro no handler: o pós-commit não roda, a compensação roda, e o erro original é o que sobe", async () => {
    const { mediator } = createInMemoryMediator();
    const chamadas: string[] = [];
    const caso: UseCase<Record<string, never>, void, string> = {
      name: "loja.cobrar",
      scope,
      prepare: async () => "cobranca-1",
      handle: async ({ afterCommit }) => {
        afterCommit(() => chamadas.push("pós-commit"));
        throw new Error("falhou na transação");
      },
      compensate: async ({ prepared }) => {
        chamadas.push(`desfaz ${prepared}`);
        throw new Error("falhou na compensação");
      },
    };
    await expect(mediator.send(caso, {})).rejects.toThrow("falhou na transação");
    expect(chamadas).toEqual(["desfaz cobranca-1"]);
  });

  test("falha no pós-commit não desfaz a resposta e é entregue ao gancho", async () => {
    const { mediator, falhas } = mediadorEspiao();
    const caso: UseCase<Record<string, never>, string> = {
      name: "loja.avisar",
      scope,
      handle: async ({ afterCommit }) => {
        afterCommit(() => {
          throw new Error("e-mail fora do ar");
        });
        return "gravado";
      },
    };
    expect(await mediator.send(caso, {})).toBe("gravado");
    expect(falhas).toEqual(["loja.avisar"]);
  });
});
