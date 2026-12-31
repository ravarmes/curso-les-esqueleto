// Os documentos, os roteiros do agente e o preset do Spec Kit combinam com o que os comandos fazem de verdade.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";
import { ATIVIDADES } from "./lib/atividades.mjs";
import { MARCA } from "./lib/case.mjs";
import { RAIZ } from "./lib/projeto.mjs";

const ler = (caminho) => readFileSync(join(RAIZ, caminho), "utf8");
const documentos = ["README.md", "AGENTS.md", "docs", "specs/README.md", "contracts", "ferramentas/preset-les", ".claude/skills", ".agents/skills"].flatMap((caminho) => {
  if (!existsSync(join(RAIZ, caminho))) return [];
  if (caminho.endsWith(".md")) return [caminho];
  return readdirSync(join(RAIZ, caminho), { recursive: true })
    .filter((arquivo) => arquivo.endsWith(".md"))
    .map((arquivo) => join(caminho, arquivo));
}).filter((documento) => !ler(documento).includes(MARCA)); // o que sai do IACASE diz o que a pessoa escreveu lá

test("todo comando que um documento cita existe no package.json", () => {
  const { scripts } = JSON.parse(ler("package.json"));
  const inexistentes = documentos.flatMap((documento) =>
    [...ler(documento).matchAll(/npm run ([a-z][\w:-]*)/g)]
      .filter(([, nome]) => !(nome in scripts))
      .map(([citado]) => `${documento}: ${citado}`),
  );
  expect(inexistentes).toEqual([]);
});

test("todo link para um arquivo do repositório aponta para um que existe", () => {
  const quebrados = documentos.flatMap((documento) =>
    [...ler(documento).matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)/g)]
      .filter(([, alvo]) => !/[[\]<>]/.test(alvo) && !documento.includes("modelos") && !existsSync(join(RAIZ, dirname(documento), alvo)))
      .map(([, alvo]) => `${documento}: ${alvo}`),
  );
  expect(quebrados).toEqual([]);
});

test("cada atividade tem o seu roteiro, com o nome dela no título e as três partes", () => {
  for (const { numero, nome, roteiro } of ATIVIDADES) {
    const texto = ler(`docs/agente/${roteiro}`);
    expect(texto.split(/\r?\n/)[0]).toBe(`# ${numero} · ${nome}`);
    expect([...texto.matchAll(/^## (.+?)\r?$/gm)].map(([, titulo]) => titulo)).toEqual(expect.arrayContaining(["Elaborar", "Conferir", "Pronta quando"]));
  }
});

test("a skill diz o mesmo nas duas pastas em que os agentes a procuram", () => {
  expect(ler(".agents/skills/atividade/SKILL.md")).toBe(ler(".claude/skills/atividade/SKILL.md"));
});
