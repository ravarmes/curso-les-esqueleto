// O agregado Obra e os seus objetos de valor. Código puro: não conhece HTTP nem SQL.
// Isbn e TituloDaObra nascem válidos pela fábrica `de`; o construtor é privado, e o `brand` impede que o TypeScript
// troque um pelo outro.
import { newUuidV7, ProblemError } from "@projeto/core";

export interface ObraProps {
  readonly id: string;
  readonly titulo: TituloDaObra;
  readonly autores: readonly string[];
  readonly assunto: string;
  readonly isbn: Isbn | null;
  readonly criadoEm: string;
}

export interface CatalogarObraInput {
  readonly titulo: string;
  readonly autores: readonly string[];
  readonly assunto: string;
  readonly isbn?: string | null;
}

export class Obra {
  private constructor(readonly props: ObraProps) {}

  /** Cria uma obra nova. Todo dado passa pelas regras aqui, e não no handler. */
  static catalogar(input: CatalogarObraInput, agora: Date = new Date()): Obra {
    return new Obra({
      id: newUuidV7(),
      titulo: TituloDaObra.de(input.titulo),
      autores: normalizarAutores(input.autores),
      assunto: textoObrigatorio(input.assunto, "assunto", 120),
      isbn: input.isbn?.trim() ? Isbn.de(input.isbn) : null,
      criadoEm: agora.toISOString(),
    });
  }
}

/** Título da obra: sem espaços nas pontas, com 1 a 200 caracteres. */
export class TituloDaObra {
  private readonly brand = "TituloDaObra";

  private constructor(readonly valor: string) {}

  static de(bruto: string): TituloDaObra {
    return new TituloDaObra(textoObrigatorio(bruto, "titulo", 200));
  }
}

/** ISBN sem espaços nem hífens, com o dígito verificador do ISBN-10 ou do ISBN-13 conferido. */
export class Isbn {
  private readonly brand = "Isbn";

  private constructor(readonly valor: string) {}

  static de(bruto: string): Isbn {
    const limpo = bruto.replace(/[\s-]+/g, "").toUpperCase();
    if (!ehIsbn10(limpo) && !ehIsbn13(limpo)) {
      throw invalido("isbn", "ISBN deve ter 10 ou 13 dígitos e o dígito verificador certo");
    }
    return new Isbn(limpo);
  }

  ehIgualA(outro: Isbn): boolean {
    return outro.valor === this.valor;
  }
}

function ehIsbn10(limpo: string): boolean {
  if (!/^\d{9}[\dX]$/.test(limpo)) return false;
  const soma = [...limpo].reduce((total, ch, i) => total + (10 - i) * (ch === "X" ? 10 : Number(ch)), 0);
  return soma % 11 === 0;
}

function ehIsbn13(limpo: string): boolean {
  if (!/^\d{13}$/.test(limpo)) return false;
  const soma = [...limpo].reduce((total, ch, i) => total + Number(ch) * (i % 2 === 0 ? 1 : 3), 0);
  return soma % 10 === 0;
}

function normalizarAutores(autores: readonly string[]): string[] {
  if (autores.length === 0 || autores.length > 20) {
    throw invalido("autores", "informe entre 1 e 20 autores");
  }
  return autores.map((autor, i) => textoObrigatorio(autor, `autores.${i}`, 120));
}

function textoObrigatorio(bruto: string, campo: string, maximo: number): string {
  const texto = bruto.trim();
  if (texto === "") throw invalido(campo, "não pode ficar vazio");
  if (texto.length > maximo) throw invalido(campo, `deve ter no máximo ${maximo} caracteres`);
  return texto;
}

function invalido(field: string, message: string): ProblemError {
  return new ProblemError("validation-error", {
    detail: "Um ou mais campos enviados são inválidos.",
    errors: [{ field, message }],
  });
}
