// O front mínimo do esqueleto: entrar, sair e a tela do exemplo. Troque-o pelas telas do seu sistema.
import type { Principal } from "@projeto/contract";
import { useEffect, useState } from "react";
import { quemSou, sair } from "./api/auth.ts";
import { quandoPerderASessao } from "./api/http.ts";
import { Login } from "./paginas/Login.tsx";
// [exemplo:inicio]
import { Acervo } from "./paginas/Acervo.tsx";
// [exemplo:fim]

type Sessao =
  | { readonly situacao: "carregando" }
  | { readonly situacao: "fora"; readonly aviso: string | null }
  | { readonly situacao: "dentro"; readonly principal: Principal };

export function App() {
  const [sessao, setSessao] = useState<Sessao>({ situacao: "carregando" });

  useEffect(() => {
    quandoPerderASessao(() => setSessao({ situacao: "fora", aviso: "A sua sessão terminou. Entre de novo." }));
    quemSou().then(
      (principal) => setSessao(principal ? { situacao: "dentro", principal } : { situacao: "fora", aviso: null }),
      (erro: Error) => setSessao({ situacao: "fora", aviso: erro.message }),
    );
  }, []);

  if (sessao.situacao === "carregando") return <main><p role="status">Carregando…</p></main>;
  if (sessao.situacao === "fora") {
    return <Login aviso={sessao.aviso} aoEntrar={(principal) => setSessao({ situacao: "dentro", principal })} />;
  }

  const { principal } = sessao;
  async function aoSair() {
    try {
      await sair();
      setSessao({ situacao: "fora", aviso: null });
    } catch (erro) {
      window.alert((erro as Error).message);
    }
  }
  return (
    <>
      <header>
        <strong>Projeto LES</strong>
        <span>
          {principal.displayName} <small>({principal.role})</small>
        </span>
        <button type="button" className="secundario" onClick={() => void aoSair()}>
          Sair
        </button>
      </header>
      <main>
        {/* Com a segunda tela, guarde qual está aberta num useState, ponha um botão para cada uma no <header> e mostre aqui só a escolhida:
            {tela === "ordens" && <Ordens principal={principal} />} */}
        {/* [exemplo:inicio] */}
        <Acervo principal={principal} />
        {/* [exemplo:fim] */}
        {/* Este recado é para quem programa. Apague-o quando a primeira tela do sistema entrar. */}
        {import.meta.env.DEV && (
          <p className="dica">
            As telas do seu sistema ficam em <code>apps/web/src/paginas/</code> e entram aqui, no <code>App.tsx</code>.
          </p>
        )}
      </main>
    </>
  );
}
