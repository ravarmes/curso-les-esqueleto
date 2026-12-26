// O que acontece quando o PostgreSQL derruba a conexão, com um servidor de mentira que fala o mínimo do protocolo.
import { type AddressInfo, createServer, type Server } from "node:net";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createManagedDatabase } from "./database.ts";

const mensagem = (tipo: string, corpo: Buffer): Buffer => {
  const tamanho = Buffer.alloc(4);
  tamanho.writeInt32BE(corpo.length + 4);
  return Buffer.concat([Buffer.from(tipo), tamanho, corpo]);
};
const PRONTO = mensagem("Z", Buffer.from("I"));
const ENTRADA_ACEITA = Buffer.concat([mensagem("R", Buffer.alloc(4)), PRONTO]);
const COMANDO_FEITO = Buffer.concat([mensagem("C", Buffer.from("SET\0")), PRONTO]);

describe("a conexão que cai", () => {
  let servidor: Server;
  let conexoes = 0;

  beforeAll(async () => {
    servidor = createServer((socket) => {
      conexoes++;
      let entrou = false;
      socket.on("error", () => undefined);
      socket.on("data", (dados) => {
        if (!entrou) {
          entrou = true;
          socket.write(ENTRADA_ACEITA);
        } else if (dados.includes("SET ROLE app")) {
          socket.write(COMANDO_FEITO);
        } else {
          socket.destroy();
        }
      });
    });
    await new Promise<void>((pronto) => servidor.listen(0, "127.0.0.1", pronto));
  });
  afterAll(() => new Promise((pronto) => servidor.close(pronto)));

  test("no meio de uma consulta, só ela falha: a API continua e a próxima consulta abre outra conexão", async () => {
    const { port } = servidor.address() as AddressInfo;
    const managed = await createManagedDatabase({ databaseUrl: `postgresql://app:x@127.0.0.1:${port}/projeto`, identity: "app" });
    try {
      // Sem o ouvinte de `error` no cliente, o Vitest acusaria aqui uma exceção não tratada.
      await expect(sql`SELECT 1`.execute(managed.db)).rejects.toThrow(/terminated/);
      await expect(sql`SELECT 2`.execute(managed.db)).rejects.toThrow(/terminated/);
      expect(conexoes).toBe(2);
    } finally {
      await managed.close();
    }
  });
});
