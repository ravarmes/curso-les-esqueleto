// Os papéis do seu sistema: acrescente os atores do Documento de Requisitos (atividade 01). O exemplo usa `administrador` e
// `usuario`: deixe os dois aqui até rodar `npm run remover:exemplo` e, depois, tire os que o seu sistema não tem.
// Cada papel ganha sozinho uma conta de teste, `<papel>@exemplo.br`.
// O contrato repete a lista em contracts/openapi/components/schemas.yaml (Role), e um teste compara as duas.
import { z } from "zod";

export const PAPEIS = ["administrador", "usuario"] as const;

export const RoleSchema = z.enum(PAPEIS);
export type Role = z.infer<typeof RoleSchema>;
