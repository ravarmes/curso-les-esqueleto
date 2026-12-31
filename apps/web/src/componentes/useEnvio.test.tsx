// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { ApiProblemError } from "../api/http.ts";
import "../testing/api.ts";
import { Aviso } from "./Aviso.tsx";
import { Campo } from "./Campo.tsx";
import { useEnvio } from "./useEnvio.ts";

const RECUSA = new ApiProblemError({
  type: "/problems/validation-error",
  title: "Dados inválidos",
  status: 400,
  errors: [
    { field: "matricula", message: "informe a matrícula" },
    { field: "codigo", message: "informe o código" },
  ],
});

const SEM_CAMPO = new ApiProblemError({ type: "/problems/version-conflict", title: "Outra pessoa mudou isto", status: 409 });

/** Um formulário em que a tela preenche a matrícula, como faz a busca por nome. */
function Balcao({ recusa = RECUSA }: { recusa?: ApiProblemError }) {
  const { falha, enviar, limpar } = useEnvio(["matricula", "codigo"]);
  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        void enviar(() => Promise.reject(recusa));
      }}
    >
      <Campo rotulo="Matrícula" name="matricula" erro={falha.campos["matricula"]} />
      <Campo rotulo="Código" name="codigo" erro={falha.campos["codigo"]} />
      {falha.geral && <Aviso texto={falha.geral} />}
      <button type="submit">Emprestar</button>
      <button type="button" onClick={() => limpar("matricula")}>
        Escolher Ana Lima
      </button>
    </form>
  );
}

describe("o envio de um formulário", () => {
  test("a recusa leva o foco ao primeiro campo errado, e de novo quando ela se repete", async () => {
    const usuario = userEvent.setup();
    render(<Balcao />);
    for (let vez = 0; vez < 2; vez++) {
      await usuario.click(screen.getByRole("button", { name: "Emprestar" }));
      expect(document.activeElement).toBe(screen.getByLabelText("Matrícula"));
    }
  });

  test("sem formulário, como no segundo passo de um cancelamento, o foco também vai ao aviso", async () => {
    function Cancelar() {
      const { falha, enviar } = useEnvio([]);
      return (
        <section>
          <Aviso texto={falha.geral} />
          <button type="button" onClick={() => void enviar(() => Promise.reject(SEM_CAMPO))}>
            Cancelar o pedido
          </button>
        </section>
      );
    }
    render(<Cancelar />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Cancelar o pedido" }));
    expect(document.activeElement).toBe(screen.getByRole("alert"));
  });

  test("no navegador que não põe o foco no botão clicado, o campo errado o recebe assim mesmo", async () => {
    render(<Balcao />);
    // O `click()` do DOM não muda o foco, como o clique no Safari
    screen.getByRole("button", { name: "Emprestar" }).click();
    await screen.findByText("informe a matrícula");
    expect(document.activeElement).toBe(screen.getByLabelText("Matrícula"));
  });

  test("limpar um campo apaga só a mensagem dele e não tira a pessoa de onde ela está", async () => {
    const usuario = userEvent.setup();
    render(<Balcao />);
    await usuario.click(screen.getByRole("button", { name: "Emprestar" }));
    const escolher = screen.getByRole("button", { name: "Escolher Ana Lima" });
    await usuario.click(escolher);
    expect(screen.queryByText("informe a matrícula")).toBeNull();
    expect(screen.getByText("informe o código")).toBeTruthy();
    expect(document.activeElement).toBe(escolher);
  });

  test("a recusa sem campo leva o foco ao aviso, que some quando a tela preenche outro aluno", async () => {
    const usuario = userEvent.setup();
    render(<Balcao recusa={SEM_CAMPO} />);
    await usuario.click(screen.getByRole("button", { name: "Emprestar" }));
    expect(document.activeElement).toBe(screen.getByRole("alert"));
    await usuario.click(screen.getByRole("button", { name: "Escolher Ana Lima" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
