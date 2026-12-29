// Esquemas que todo módulo usa: identificador, data, paginação, sessão e resultado da auditoria.
// Todo corpo de escrita usa `.strict()`, que recusa com 400 o campo que o contrato não declara.
import { z } from "zod";
import { ptBR } from "zod/locales";
import { RoleSchema } from "./papeis.ts";

// O limite sem mensagem escrita é explicado em português.
z.config(ptBR());

export const IdSchema = z.string().uuid({ message: "identificador UUID inválido" });
export const TimestampSchema = z.string().datetime({ message: "data e hora ISO-8601 UTC inválidas" });
export const DateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "data deve seguir AAAA-MM-DD");

export const LimitQuerySchema = z.coerce
  .number()
  .int("limite deve ser inteiro")
  .min(1, "limite mínimo é 1")
  .max(100, "limite máximo é 100")
  .default(20);

export const CursorQuerySchema = z.string().min(1).max(512).optional();

export const PaginationQuerySchema = z.object({ limit: LimitQuerySchema, cursor: CursorQuerySchema }).strict();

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
