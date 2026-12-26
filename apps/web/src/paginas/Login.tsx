import type { Principal } from "@projeto/contract";
import type { FormEvent } from "react";
import { entrar } from "../api/auth.ts";
import { Campo } from "../componentes/Campo.tsx";
import { useEnvio } from "../componentes/useEnvio.ts";

export function Login({ aviso, aoEntrar }: { aviso: string | null; aoEntrar: (principal: Principal) => void }) {
  const { enviando, falha, enviar } = useEnvio(["email", "password"]);

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    void enviar(async () => {
      aoEntrar(await entrar({ email: String(dados.get("email")), password: String(dados.get("password")) }));
    });
  }

  return (
    <main className="login">
      <form className="cartao" onSubmit={aoEnviar} noValidate>
        <h1>Entrar</h1>
        {(falha.geral ?? aviso) && (
          <p className="aviso" role="alert">
            {falha.geral ?? aviso}
          </p>
        )}
        <Campo rotulo="E-mail" name="email" type="email" autoComplete="username" erro={falha.campos["email"]} />
        <Campo rotulo="Senha" name="password" type="password" autoComplete="current-password" erro={falha.campos["password"]} />
        <button type="submit" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
        {import.meta.env.DEV && (
          <p className="dica">
            Contas de teste: uma para cada papel, como <code>papel@exemplo.br</code>, com a senha <code>senha-de-teste</code>. O
            terminal da API lista todas.
          </p>
        )}
      </form>
    </main>
  );
}
