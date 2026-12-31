// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import "../testing/api.ts";
import { ListaComBusca } from "./ListaComBusca.tsx";

const PECAS = [
  { valor: "1", texto: "Filtro de óleo · R$ 35,00" },
  { valor: "2", texto: "Pastilha de freio · R$ 90,00" },
  { valor: "3", texto: "Óleo 5W30 · R$ 60,00" },
];
function Tela({ aoEnviar = () => {} }: { aoEnviar?: () => void }) {
  const [valor, setValor] = useState("");
  return (
    <form onSubmit={aoEnviar}>
      <ListaComBusca rotulo="Peça" busca="Buscar peça pelo nome" opcoes={PECAS} valor={valor} aoMudar={setValor} />
      <button type="submit">Gravar</button>
    </form>
  );
}
const naLista = () => screen.getAllByRole("option").map((opcao) => opcao.textContent);

describe("a lista com busca", () => {
  test("o que se escreve encurta a lista, sem acento e em qualquer ordem, e a tela diz quantas sobraram", async () => {
    const usuario = userEvent.setup();
    render(<Tela />);
    await usuario.type(screen.getByLabelText("Buscar peça pelo nome"), "oleo filtro");
    expect(naLista()).toEqual(["Escolha…", "Filtro de óleo · R$ 35,00"]);
    expect(screen.getByText("Na lista abaixo: 1.")).toBeTruthy();
  });

  test("o CPF é achado com ou sem os pontos", async () => {
    const usuario = userEvent.setup();
    const clientes = [{ valor: "1", texto: "Maria · 123.456.789-09" }, { valor: "2", texto: "João · 987.654.321-00" }];
    render(<ListaComBusca rotulo="Cliente" busca="Buscar por nome ou CPF" opcoes={clientes} valor="" aoMudar={() => {}} />);
    const busca = screen.getByLabelText("Buscar por nome ou CPF");
    for (const procurado of ["98765432100", "987.654", "joao 987"]) {
      await usuario.clear(busca);
      await usuario.type(busca, procurado);
      expect(naLista(), procurado).toEqual(["Escolha…", "João · 987.654.321-00"]);
    }
  });

  test("a escolhida continua escolhida quando a busca muda, e a busca sem resultado diz isso", async () => {
    const usuario = userEvent.setup();
    render(<Tela />);
    await usuario.selectOptions(screen.getByLabelText("Peça"), "2");
    await usuario.type(screen.getByLabelText("Buscar peça pelo nome"), "vela");
    expect(screen.getByLabelText("Peça")).toHaveProperty("value", "2");
    expect(screen.getByText("Nada encontrado. Confira o que você escreveu.")).toBeTruthy();
  });

  test("depois de gravar, a tela limpa a escolha, e a busca vai junto: a lista volta inteira para o próximo", async () => {
    const usuario = userEvent.setup();
    function Balcao() {
      const [valor, setValor] = useState("");
      return (
        <>
          <ListaComBusca rotulo="Peça" busca="Buscar peça pelo nome" opcoes={PECAS} valor={valor} aoMudar={setValor} />
          <button type="button" onClick={() => setValor("")}>
            Gravar
          </button>
        </>
      );
    }
    render(<Balcao />);
    await usuario.type(screen.getByLabelText("Buscar peça pelo nome"), "oleo");
    await usuario.selectOptions(screen.getByLabelText("Peça"), "3");
    await usuario.click(screen.getByRole("button", { name: "Gravar" }));
    expect(screen.getByLabelText("Buscar peça pelo nome")).toHaveProperty("value", "");
    expect(naLista()).toHaveLength(4);
  });

  test("quando quem filtra é a API, a peça avisa o termo e mostra o que a tela lhe der", async () => {
    const usuario = userEvent.setup();
    const aoBuscar = vi.fn();
    render(<ListaComBusca rotulo="Aluno" busca="Buscar aluno por nome ou matrícula" opcoes={[{ valor: "9", texto: "Ana Lima" }]} valor="" aoMudar={() => {}} aoBuscar={aoBuscar} />);
    expect(aoBuscar).toHaveBeenLastCalledWith("");
    await usuario.type(screen.getByLabelText("Buscar aluno por nome ou matrícula"), "2027");
    expect(aoBuscar).toHaveBeenLastCalledWith("2027");
    expect(naLista()).toEqual(["Escolha…", "Ana Lima"]);
  });

  test("a escolhida continua à vista quando a API responde a outra busca sem ela", async () => {
    const usuario = userEvent.setup();
    const alunos = [{ valor: "1", texto: "Ana Lima" }, { valor: "2", texto: "Bruno Reis" }];
    function Balcao() {
      const [valor, setValor] = useState("");
      const [achados, setAchados] = useState(alunos);
      const buscar = (termo: string) => setAchados(alunos.filter(({ texto }) => texto.toLowerCase().includes(termo)));
      return <ListaComBusca rotulo="Aluno" busca="Buscar aluno" opcoes={achados} valor={valor} aoMudar={setValor} aoBuscar={buscar} />;
    }
    render(<Balcao />);
    await usuario.selectOptions(screen.getByLabelText("Aluno"), "1");
    await usuario.type(screen.getByLabelText("Buscar aluno"), "bru");
    expect(naLista()).toEqual(["Escolha…", "Ana Lima", "Bruno Reis"]);
    expect(screen.getByLabelText("Aluno")).toHaveProperty("value", "1");
    expect(screen.getByText("Na lista abaixo: 1.")).toBeTruthy();
    // Trocada a escolha, a anterior sai
    await usuario.selectOptions(screen.getByLabelText("Aluno"), "2");
    expect(naLista()).toEqual(["Escolha…", "Bruno Reis"]);
  });

  test("com a busca a caminho, a peça não diz que nada foi encontrado", async () => {
    const usuario = userEvent.setup();
    const tela = (buscando: boolean) => <ListaComBusca rotulo="Aluno" busca="Buscar aluno" opcoes={[]} valor="" aoMudar={() => {}} aoBuscar={() => {}} buscando={buscando} />;
    const { rerender } = render(tela(true));
    await usuario.type(screen.getByLabelText("Buscar aluno"), "ana");
    expect(screen.queryByText(/Nada encontrado/)).toBeNull();
    rerender(tela(false));
    expect(screen.getByText(/Nada encontrado/)).toBeTruthy();
  });

  test("o Enter na busca não envia o formulário", async () => {
    const aoEnviar = vi.fn((evento?: Event) => evento?.preventDefault());
    const usuario = userEvent.setup();
    render(<Tela aoEnviar={aoEnviar} />);
    await usuario.type(screen.getByLabelText("Buscar peça pelo nome"), "oleo{Enter}");
    expect(aoEnviar).not.toHaveBeenCalled();
  });
});
