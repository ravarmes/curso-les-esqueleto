// npm run remover:exemplo: apaga o módulo de exemplo, no começo da atividade 07. O jeito de escrever uma fatia fica em docs/agente/exemplo-de-fatia.md.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { temExemplo } from "./lib/case.mjs";
import { cortarExemplo, quebraDe } from "./lib/marcadores.mjs";
import { comando, ErroDeUso, MODELO_DO_BANCO, mostrarMudancas, Mudancas, RAIZ, relativo, rodar, rodarNpm } from "./lib/projeto.mjs";
import { gerarDocumentos } from "./lib/specs.mjs";

const DO_EXEMPLO = [
  "packages/modules/acervo",
  "packages/contract/src/acervo.ts",
  "contracts/openapi/paths/acervo.yaml",
  "contracts/db/migrations/0002_acervo.sql",
  "docs/case/exemplo-acervo.json",
  "specs/001-exemplo-acervo",
  "apps/api-node/src/acervo.e2e.test.ts",
  "apps/web/src/api/acervo.ts",
  "apps/web/src/paginas/Acervo.tsx",
  "apps/web/src/paginas/Acervo.test.tsx",
  "ferramentas/exemplo-de-fatia.mjs",
  "ferramentas/exemplo-de-fatia.test.mjs",
];

await comando(async () => {
  const existentes = DO_EXEMPLO.filter((caminho) => existsSync(join(RAIZ, caminho)));
  const marcados = arquivosComMarcador();
  // Um módulo `acervo` sem nenhum sinal do exemplo é do aluno: toda biblioteca tem o seu.
  if (marcados.length === 0 && !temExemplo(RAIZ)) {
    console.log(`O exemplo já foi removido.${existentes.length > 0 ? " O módulo acervo que está aqui é seu, e nada nele muda." : ""}`);
    return 0;
  }
  recusarSeAlguemUsa();
  exigirGitLimpo();

  const mudancas = new Mudancas();
  for (const caminho of marcados) mudancas.editar(caminho, (texto) => cortarExemplo(texto, caminho));
  mudancas.editar("apps/api-node/package.json", (texto) => {
    const manifesto = JSON.parse(texto);
    delete manifesto.dependencies["@projeto/module-acervo"];
    return `${JSON.stringify(manifesto, null, 2)}\n`.replaceAll("\n", quebraDe(texto));
  });
  // O npm install não tira o módulo da trava: deixa a entrada dele lá, marcada como "extraneous".
  mudancas.editar("package-lock.json", (texto) => {
    const trava = JSON.parse(texto);
    delete trava.packages["node_modules/@projeto/module-acervo"];
    delete trava.packages["packages/modules/acervo"];
    return `${JSON.stringify(trava, null, 2)}\n`.replaceAll("\n", quebraDe(texto));
  });
  mudancas.editar("contracts/db/README.md", (texto) =>
    texto.split("\n").filter((linha) => !linha.includes("`mod_acervo`")).join("\n"),
  );
  mudancas.editar("README.md", (texto) =>
    texto
      .replace("login, auditoria, um módulo de exemplo e as verificações", "login, auditoria e as verificações")
      .split(/(?<=\n)/)
      .filter((linha) => !linha.startsWith("| `npm run remover:exemplo`"))
      .join(""),
  );
  mostrarMudancas(mudancas.gravar());
  for (const caminho of existentes) {
    rmSync(join(RAIZ, caminho), { recursive: true });
    console.log(`  apagado  ${caminho}`);
  }
  atualizarDocumentos();

  console.log("\nAtualizando os pacotes (npm install)...");
  const { codigo, saida } = await rodarNpm(["install", "--no-audit", "--no-fund"]);
  if (codigo !== 0) throw new ErroDeUso(`O npm install falhou; rode-o de novo antes de seguir.\n\n${saida}`);
  await atualizarModeloDoBanco();
  const verificacao = await rodar(["ferramentas/verificar.mjs"], { mostrar: true });
  console.log(`
O exemplo saiu. Confira o que mudou com git status e faça o commit.
Se o sistema já foi implantado com o exemplo, a migration 0002 já rodou no banco de lá, e a API não sobe sem ela:
nesse caso, crie um banco vazio e implante de novo.`);
  return verificacao.codigo;
});

/** Os requisitos, o domínio, as classes e o AGENTS.md falavam do exemplo. Passam a falar do projeto do aluno ou a dizer o que falta. */
function atualizarDocumentos() {
  try {
    const { avisos, ...mudancas } = gerarDocumentos();
    mostrarMudancas(mudancas);
    for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  } catch (error) {
    if (!(error instanceof ErroDeUso)) throw error;
    console.log(`\naviso: os documentos gerados ficaram como estavam. Resolva isto e rode npm run specs:\n${error.message}`);
  }
}

/** O modelo do banco ainda tinha a tabela de obras. Só o reescreve quem o tem, e uma falha aqui não desfaz o resto. */
async function atualizarModeloDoBanco() {
  if (!existsSync(join(RAIZ, MODELO_DO_BANCO))) return;
  const { codigo, saida } = await rodarNpm(["run", "--silent", "banco"]);
  console.log(codigo === 0 ? saida.trimEnd() : `\naviso: ${MODELO_DO_BANCO} ficou como estava. Resolva isto e rode npm run banco:\n${saida.trimEnd()}`);
}

/** O comando apaga pastas inteiras, e nelas pode haver algo seu: com tudo num commit, dá para voltar atrás. */
function exigirGitLimpo() {
  const { status, stdout } = spawnSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: RAIZ, encoding: "utf8" });
  if (status !== 0) throw new ErroDeUso("O projeto não está num repositório Git, e este comando apaga arquivos. Faça antes: git init, git add . e git commit.");
  if (stdout.trim() !== "") {
    const mudados = stdout.trimEnd().split("\n");
    const resto = mudados.length > 10 ? `\ne mais ${mudados.length - 10}` : "";
    throw new ErroDeUso(`Faça o commit antes: este comando apaga arquivos, e há mudanças fora de um commit. Nada foi alterado.\n${mudados.slice(0, 10).join("\n")}${resto}`);
  }
}

/** Um módulo do aluno que usa a fachada do Acervo deixaria de compilar: melhor dizer antes. */
function recusarSeAlguemUsa() {
  const usam = arquivos(["packages/modules", "apps"], /\.tsx?$/).filter(
    (caminho) =>
      !DO_EXEMPLO.some((doExemplo) => caminho === doExemplo || caminho.startsWith(`${doExemplo}/`)) &&
      /@projeto\/module-acervo|\b(ObraDto|CatalogarObraRequest)\b|["'][^"']*\/acervo\.ts["']|\/Acervo\.tsx["']/.test(cortarExemplo(ler(caminho), caminho)),
  );
  if (usam.length > 0) {
    throw new ErroDeUso(`O exemplo ainda é usado em:\n${usam.map((c) => `  ${c}`).join("\n")}\nTire esse uso e rode de novo. Nada foi alterado.`);
  }
}

function arquivosComMarcador() {
  return [...arquivos(["packages", "apps", "contracts", "docs"], /\.(tsx?|ya?ml|md|sql)$/), "README.md"].filter((caminho) => ler(caminho).includes("[exemplo:inicio]"));
}

function arquivos(pastas, extensao) {
  const achados = [];
  const percorrer = (pasta) => {
    if (!existsSync(pasta)) return;
    for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
      if (["node_modules", "dist"].includes(entrada.name)) continue;
      const caminho = join(pasta, entrada.name);
      if (entrada.isDirectory()) percorrer(caminho);
      else if (extensao.test(entrada.name)) achados.push(relativo(caminho));
    }
  };
  for (const pasta of pastas) percorrer(join(RAIZ, pasta));
  return achados;
}

function ler(caminho) {
  return readFileSync(join(RAIZ, caminho), "utf8");
}
