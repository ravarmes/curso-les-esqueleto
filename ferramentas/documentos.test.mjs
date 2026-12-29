// Os documentos e os modelos do Spec Kit combinam com o que os comandos fazem de verdade.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { MARCA } from "./lib/case.mjs";
import { RAIZ } from "./lib/projeto.mjs";

const ler = (caminho) => readFileSync(join(RAIZ, caminho), "utf8");
const documentos = ["README.md", "AGENTS.md", "docs", "specs/README.md", "contracts", "ferramentas/preset-les"].flatMap((caminho) => {
  if (!existsSync(join(RAIZ, caminho))) return [];
  if (caminho.endsWith(".md")) return [caminho];
  return readdirSync(join(RAIZ, caminho), { recursive: true })
    .filter((arquivo) => arquivo.endsWith(".md"))
    .map((arquivo) => join(caminho, arquivo));
}).filter((documento) => !ler(documento).includes(MARCA)); // o que sai do CASE diz o que a pessoa escreveu lá

test("todo comando que um documento cita existe no package.json", () => {
  const { scripts } = JSON.parse(ler("package.json"));
  const inexistentes = documentos.flatMap((documento) =>
    [...ler(documento).matchAll(/npm run ([a-z][\w:-]*)/g)]
      .filter(([, nome]) => !(nome in scripts))
      .map(([citado]) => `${documento}: ${citado}`),
  );
  expect(inexistentes).toEqual([]);
});
