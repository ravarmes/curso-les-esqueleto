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

async function incluir(isbn: string) {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText("Título"), "Domain-Driven Design");
  await usuario.type(screen.getByLabelText("Autores"), "Eric Evans");
  await usuario.type(screen.getByLabelText("Assunto"), "Engenharia de software");
  if (isbn) await usuario.type(screen.getByLabelText("ISBN (opcional)"), isbn);
  await usuario.click(screen.getByRole("button", { name: "Incluir" }));
}
async function visualizar(id: string) {
  const usuario = userEvent.setup();
  await usuario.clear(screen.getByLabelText("Identificador"));
  await usuario.type(screen.getByLabelText("Identificador"), id);
  await usuario.click(screen.getByRole("button", { name: "Visualizar" }));
}
/** O campo com a mensagem que o leitor de tela lê junto com ele. Uma mensagem solta na página não serve. */
const campoComErro = (rotulo: string, mensagem: RegExp) => screen.findByRole("textbox", { name: rotulo, description: mensagem });

describe("spec 001 · a tela do Acervo", () => {
  test("[1.1] o administrador inclui a obra e vê os dados da obra que foi gravada", async () => {
    const api = apiDeMentira();
    api.responde<ObraDto>("POST", OBRAS, OBRA, 201);
    render(<Acervo principal={pessoa("administrador")} />);
    // O leitor de tela só anuncia o que entra numa região que já estava na página.
    const resultado = screen.getByRole("status");
    await incluir(" 978-0-321-12521-7 ");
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
    await incluir("9780321125218");
    expect(document.activeElement).toBe(await campoComErro("ISBN (opcional)", /o dígito verificador não confere/));
    expect(screen.getByLabelText("Título")).toHaveProperty("value", "Domain-Driven Design");
  });

  test("[1.3] o ISBN repetido aparece no campo do ISBN, com a mensagem da API", async () => {
    apiDeMentira().recusa("POST", OBRAS, "isbn-ja-cadastrado", { detail: "Já existe uma obra com este ISBN." });
    render(<Acervo principal={pessoa("administrador")} />);
    await incluir("9780321125217");
    expect(await campoComErro("ISBN (opcional)", /Já existe uma obra com este ISBN/)).toBeTruthy();
  });

  test("a recusa que não é de um campo aparece logo acima do botão e recebe o foco, para não ficar fora da vista", async () => {
    apiDeMentira().recusa("POST", OBRAS, "service-unavailable", { detail: "O catálogo nacional não respondeu." });
    render(<Acervo principal={pessoa("administrador")} />);
    await incluir("9780321125217");
    const aviso = await screen.findByRole("alert");
    expect(aviso.textContent).toBe("O catálogo nacional não respondeu.");
    expect(document.activeElement).toBe(aviso);
    expect(aviso.nextElementSibling).toBe(screen.getByRole("button", { name: "Incluir" }));
  });

  test("[1.4] quem não é administrador não vê o formulário, e a tela diz a quem pedir", () => {
    apiDeMentira();
    render(<Acervo principal={pessoa("usuario")} />);
    expect(screen.queryByRole("button", { name: "Incluir" })).toBeNull();
    expect(screen.getByText(/Só o administrador inclui/)).toBeTruthy();
  });

  test("[2.1] qualquer pessoa que entrou visualiza a obra e vê o título, os autores, o assunto e o ISBN", async () => {
    apiDeMentira().responde<ObraDto>("GET", `${OBRAS}/${ID}`, OBRA);
    render(<Acervo principal={pessoa("usuario")} />);
    await visualizar(ID);
    const resultado = within(screen.getByRole("status"));
    for (const texto of ["Domain-Driven Design", "Eric Evans", "Engenharia de software", "9780321125217"]) {
      expect(await resultado.findByText(texto)).toBeTruthy();
    }
  });

  test("visualizar com o campo em branco pede o identificador, sem chamar a API: o endereço vazio seria o de outra rota", async () => {
    const api = apiDeMentira();
    render(<Acervo principal={pessoa("usuario")} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Visualizar" }));
    expect(await campoComErro("Identificador", /informe o identificador/)).toBeTruthy();
    expect(api.pedidos).toEqual([]);
  });

  test("[2.2] a obra que não existe é avisada no campo do identificador, sem deixar na tela a consulta anterior", async () => {
    const api = apiDeMentira();
    api.responde<ObraDto>("GET", `${OBRAS}/${ID}`, OBRA);
    render(<Acervo principal={pessoa("usuario")} />);
    await visualizar(ID);
    await within(screen.getByRole("status")).findByText("Eric Evans");
    api.recusa("GET", `${OBRAS}/${OUTRO_ID}`, "not-found", { detail: "Obra não encontrada." });
    await visualizar(OUTRO_ID);
    expect(await campoComErro("Identificador", /Obra não encontrada/)).toBeTruthy();
    expect(screen.queryByText("Eric Evans")).toBeNull();
  });
});
