// As rotas de /api que dispensam login. Toda rota fora desta lista exige uma sessão.
// Acrescente aqui o que o contrato marca com `security: []`, como um cadastro aberto ao público.
export const ROTAS_PUBLICAS: readonly { readonly metodo: string; readonly caminho: string }[] = [
  { metodo: "POST", caminho: "/api/v1/auth/login" },
];
