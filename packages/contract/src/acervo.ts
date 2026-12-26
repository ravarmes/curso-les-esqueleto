// O contrato do módulo Acervo em Zod. Os mesmos campos e limites estão em contracts/openapi/components/schemas.yaml.
import { z } from "zod";
import { IdSchema, TimestampSchema } from "./comum.ts";

export const ObraSchema = z.object({
  id: IdSchema,
  titulo: z.string().min(1).max(200),
  autores: z.array(z.string().min(1).max(120)).min(1).max(20),
  assunto: z.string().min(1).max(120),
  isbn: z.string().nullable(),
  criadoEm: TimestampSchema,
});
export type ObraDto = z.infer<typeof ObraSchema>;

export const CatalogarObraRequestSchema = z
  .object({
    titulo: z.string().trim().min(1, "título é obrigatório").max(200, "título tem no máximo 200 caracteres"),
    autores: z
      .array(z.string().trim().min(1, "autor não pode ser vazio").max(120, "autor tem no máximo 120 caracteres"))
      .min(1, "informe ao menos um autor")
      .max(20, "máximo de 20 autores"),
    assunto: z.string().trim().min(1, "assunto é obrigatório").max(120, "assunto tem no máximo 120 caracteres"),
    isbn: z.string().trim().min(10, "ISBN inválido").max(20, "ISBN inválido").nullable().optional(),
  })
  .strict();
export type CatalogarObraRequest = z.infer<typeof CatalogarObraRequestSchema>;

export const ObraIdParamsSchema = z.object({ obraId: IdSchema }).strict();
