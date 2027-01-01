// A tela do exemplo (spec 001): incluir e visualizar, com cada recusa da API no lugar dela.
import type { ObraDto, Principal } from "@projeto/contract";
import { type FormEvent, useState } from "react";
import { incluirObra, visualizarObra } from "../api/acervo.ts";
import { Aviso } from "../componentes/Aviso.tsx";
import { Campo } from "../componentes/Campo.tsx";
import { useEnvio } from "../componentes/useEnvio.ts";
import { dataEHora } from "../datas.ts";

export function Acervo({ principal }: { principal: Principal }) {
  const [incluida, setIncluida] = useState<ObraDto | null>(null);
  const [obra, setObra] = useState<ObraDto | null>(null);

  function aoIncluir(nova: ObraDto) {
    setIncluida(nova);
    setObra(nova);
  }

  return (
    <>
      <h1>Acervo</h1>
      <div className="colunas">
        {principal.role === "administrador" ? (
          <Incluir aoIncluir={aoIncluir} />
        ) : (
          <p className="cartao">Só o administrador inclui obras. Peça a ele o identificador da obra para vê-la.</p>
        )}
        <section className="cartao">
          <h2>Visualizar obra</h2>
          {/* A chave recomeça a consulta a cada obra incluída, já com o identificador dela no campo. */}
          <Visualizar key={incluida?.id} obraId={incluida?.id} aoVisualizar={setObra} />
          {/* Fora do que a chave recomeça: o leitor de tela só anuncia o que entra numa região que já estava na página. */}
          <div role="status">{obra && <Dados obra={obra} />}</div>
        </section>
      </div>
    </>
  );
}

function Incluir({ aoIncluir }: { aoIncluir: (obra: ObraDto) => void }) {
  const { enviando, falha, enviar } = useEnvio(["titulo", "autores", "assunto", "isbn"], { "isbn-ja-cadastrado": "isbn" });

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const dados = new FormData(formulario);
    const texto = (campo: string) => String(dados.get(campo)).trim();
    void enviar(async () => {
      aoIncluir(
        await incluirObra({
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
      <h2>Incluir obra</h2>
      <Campo rotulo="Título" name="titulo" erro={falha.campos["titulo"]} />
      <Campo rotulo="Autores" name="autores" linhas={2} dica="Um por linha." erro={falha.campos["autores"]} />
      <Campo rotulo="Assunto" name="assunto" erro={falha.campos["assunto"]} />
      <Campo rotulo="ISBN (opcional)" name="isbn" dica="Com ou sem hífens." erro={falha.campos["isbn"]} />
      <Aviso texto={falha.geral} />
      <button type="submit" disabled={enviando}>
        {enviando ? "Incluindo…" : "Incluir"}
      </button>
    </form>
  );
}

function Visualizar({ obraId, aoVisualizar }: { obraId: string | undefined; aoVisualizar: (obra: ObraDto | null) => void }) {
  const { enviando, falha, enviar } = useEnvio(["obraId"], { "not-found": "obraId" });

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const procurada = String(new FormData(evento.currentTarget).get("obraId")).trim();
    void enviar(async () => {
      aoVisualizar(null);
      aoVisualizar(await visualizarObra(procurada));
    });
  }

  return (
    <form onSubmit={aoEnviar} noValidate>
      <Campo rotulo="Identificador" name="obraId" defaultValue={obraId} erro={falha.campos["obraId"]} />
      <Aviso texto={falha.geral} />
      <button type="submit" className="secundario" disabled={enviando}>
        {enviando ? "Buscando…" : "Visualizar"}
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
      <dt>Incluída em</dt>
      <dd>{dataEHora(obra.criadoEm)}</dd>
    </dl>
  );
}
