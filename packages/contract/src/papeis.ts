// Os papéis do seu sistema: troque pelos atores do Documento de Requisitos (atividade 01).
// O contrato repete a lista em contracts/openapi/components/schemas.yaml (Role), e um teste compara as duas.
import { z } from "zod";

export const PAPEIS = ["administrador", "usuario"] as const;

export const RoleSchema = z.enum(PAPEIS);
export type Role = z.infer<typeof RoleSchema>;
