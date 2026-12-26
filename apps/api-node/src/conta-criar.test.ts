import { describe, expect, test } from "vitest";
import { lerBanco, lerDados } from "./conta-criar.ts";

function perguntas(...respostas: string[]) {
  const feitas: { pergunta: string; oculta: boolean }[] = [];
  const perguntar = async (pergunta: string, oculta = false) => {
    feitas.push({ pergunta, oculta });
    return respostas.shift() ?? expect.fail(`pergunta a mais: ${pergunta}`);
  };
  return { feitas, perguntar };
}

describe("conta:criar", () => {
  test("pergunta o que falta e esconde só a senha", async () => {
    const { feitas, perguntar } = perguntas("ana@loja.br", "Ana", "administrador", "senha-forte", "senha-forte");
    expect(await lerDados([], {}, perguntar)).toEqual({ email: "ana@loja.br", displayName: "Ana", role: "administrador", password: "senha-forte" });
    expect(feitas.map((f) => f.oculta)).toEqual([false, false, false, true, true]);
  });

  test("com as opções e a variável SENHA, não pergunta nada", async () => {
    const { feitas, perguntar } = perguntas();
    const args = ["--email", "ana@loja.br", "--nome", "Ana", "--papel", "usuario"];
    expect(await lerDados(args, { SENHA: "senha-forte" }, perguntar)).toMatchObject({ role: "usuario", password: "senha-forte" });
    expect(feitas).toEqual([]);
  });

  test("recusa papel que não existe, senhas diferentes e opção desconhecida", async () => {
    await expect(lerDados([], {}, perguntas("a@b.br", "Ana", "gerente").perguntar)).rejects.toThrow(/"gerente" não existe/);
    await expect(lerDados([], {}, perguntas("a@b.br", "Ana", "usuario", "um-segredo", "outro").perguntar)).rejects.toThrow(/diferentes/);
    await expect(lerDados(["--senha", "x"], {}, perguntas().perguntar)).rejects.toThrow(/senha/);
  });

  test("sem banco de verdade, para e diz o que configurar", () => {
    for (const env of [{}, { DATABASE_URL: " " }, { DATABASE_URL: "pglite://memory" }]) {
      expect(() => lerBanco(env)).toThrow(/DATABASE_URL.*\.env/s);
    }
    expect(lerBanco({ DATABASE_URL: "postgresql://a@b/c" })).toBe("postgresql://a@b/c");
  });
});
