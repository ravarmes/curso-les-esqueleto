// @vitest-environment jsdom
// O teste de uma tela: ele a usa como uma pessoa usaria, pelo rótulo e pelo texto do botão.
import { type LoginResult, PAPEIS } from "@projeto/contract";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { apiDeMentira } from "../testing/api.ts";
import { Login } from "./Login.tsx";

const LOGIN = "/api/v1/auth/login";
const RESULTADO: LoginResult = {
  principal: { userId: "5a0d3c1e-6f0b-4b53-9a53-0d9d3b1c7a01", role: PAPEIS[0], displayName: "Rita Campos", email: "rita@exemplo.br" },
  accessToken: "token-de-teste",
};

async function preencherEEnviar(email: string, senha: string) {
  const pessoa = userEvent.setup();
  if (email) await pessoa.type(screen.getByLabelText("E-mail"), email);
  if (senha) await pessoa.type(screen.getByLabelText("Senha"), senha);
  await pessoa.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("a tela de login", () => {
  test("manda o que a pessoa digitou e entrega quem entrou", async () => {
    const api = apiDeMentira();
    api.responde<LoginResult>("POST", LOGIN, RESULTADO);
    const aoEntrar = vi.fn();
    render(<Login aviso={null} aoEntrar={aoEntrar} />);
    await preencherEEnviar("rita@exemplo.br", "senha-de-teste");
    expect(api.pedidos).toEqual([{ metodo: "POST", caminho: LOGIN, corpo: { email: "rita@exemplo.br", password: "senha-de-teste" } }]);
    expect(aoEntrar).toHaveBeenCalledExactlyOnceWith(RESULTADO.principal);
  });

  test("enquanto a API não responde, o botão diz o que está acontecendo e não aceita outro clique", async () => {
    const soltar = apiDeMentira().segura<LoginResult>("POST", LOGIN, RESULTADO);
    render(<Login aviso={null} aoEntrar={() => {}} />);
    await preencherEEnviar("rita@exemplo.br", "senha-de-teste");
    expect(screen.getByRole("button", { name: "Entrando…" })).toHaveProperty("disabled", true);
    soltar();
    expect(await screen.findByRole("button", { name: "Entrar" })).toHaveProperty("disabled", false);
  });

  test("a recusa da API aparece num aviso, e o que a pessoa digitou continua na tela", async () => {
    apiDeMentira().recusa("POST", LOGIN, "unauthenticated", { detail: "E-mail ou senha incorretos." });
    render(<Login aviso={null} aoEntrar={() => {}} />);
    await preencherEEnviar("rita@exemplo.br", "outra");
    expect((await screen.findByRole("alert")).textContent).toBe("E-mail ou senha incorretos.");
    expect(screen.getByLabelText("E-mail")).toHaveProperty("value", "rita@exemplo.br");
  });

  test("o dado errado é apontado no campo dele, com a mensagem ligada a ele, e recebe o foco", async () => {
    apiDeMentira().recusa("POST", LOGIN, "validation-error", { errors: [{ field: "email", message: "e-mail inválido" }] });
    render(<Login aviso={null} aoEntrar={() => {}} />);
    await preencherEEnviar("rita", "senha-de-teste");
    // A descrição é o que o leitor de tela lê junto com o campo: uma mensagem solta na página não passa aqui.
    const email = await screen.findByRole("textbox", { name: "E-mail", description: "e-mail inválido" });
    expect(document.activeElement).toBe(email);
  });
});
