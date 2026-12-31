// Esquemas que todo módulo usa: identificador, data, paginação, sessão e resultado da auditoria.
// Todo corpo de escrita usa `.strict()`, que recusa com 400 o campo que o contrato não declara.
import { z } from "zod";
import { ptBR } from "zod/locales";
import { RoleSchema } from "./papeis.ts";

// O limite sem mensagem escrita é explicado em português.
z.config(ptBR());

// A mensagem de cada campo do pedido é a que a pessoa lê na tela. O id que ela escolhe numa lista leva a sua:
// `z.string("escolha a peça").uuid("escolha a peça")`. O número também: `z.number("informe a quantidade em número inteiro, como 2")`.
export const IdSchema = z.string().uuid({ message: "identificador inválido" });
// O campo de data em branco chega como "", e a tela mostra dia, mês e ano: a mensagem não fala do formato que vai no pedido.
export const TimestampSchema = z.iso.datetime("informe a data e a hora");
export const DateOnlySchema = z.iso.date("informe a data, com um dia que existe");

export const LimitQuerySchema = z.coerce
  .number()
  .int("limite deve ser inteiro")
  .min(1, "limite mínimo é 1")
  .max(100, "limite máximo é 100")
  .default(20);

export const CursorQuerySchema = z.string().min(1).max(512).optional();

export const PaginationQuerySchema = z.object({ limit: LimitQuerySchema, cursor: CursorQuerySchema }).strict();

/** A resposta de toda consulta em páginas: `paginaDe(PecaSchema)`. O `toPage` do núcleo a monta, e o `todasAsPaginas` do front a lê. */
export const paginaDe = <Item extends z.ZodType>(item: Item) => z.object({ itens: z.array(item), nextCursor: z.string().nullable() });
export interface Pagina<Item> {
  readonly itens: readonly Item[];
  readonly nextCursor: string | null;
}

export const ResultadoDaAuditoriaSchema = z.enum(["sucesso", "negado", "erro"]);
export type ResultadoDaAuditoria = z.infer<typeof ResultadoDaAuditoriaSchema>;

/** Quem está logado: é o que o caso de uso recebe em `principal`. */
export const PrincipalSchema = z.object({
  userId: IdSchema,
  role: RoleSchema,
  displayName: z.string(),
  email: z.string().email(),
});
export type Principal = z.infer<typeof PrincipalSchema>;

export const LoginRequestSchema = z
  .object({
    email: z.string().trim().email("e-mail inválido").max(160, "e-mail tem no máximo 160 caracteres"),
    password: z.string().min(1, "informe a senha").max(128, "senha tem no máximo 128 caracteres"),
  })
  .strict();
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const LoginResultSchema = z.object({
  principal: PrincipalSchema,
  accessToken: z.string(),
});
export type LoginResult = z.infer<typeof LoginResultSchema>;
