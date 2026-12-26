// npm run agente -- <agente>: instala os comandos do Spec Kit, com o preset do curso, para o agente de IA que você usa.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { comando, ErroDeUso, RAIZ } from "./lib/projeto.mjs";

// A versão é fixa, para a turma inteira ter os mesmos comandos.
const SPEC_KIT = "git+https://github.com/github/spec-kit.git@v1.5.1";
const PRESET = "les";

const AGENTES = {
  copilot: { integracao: "copilot", nome: "GitHub Copilot" },
  claude: { integracao: "claude", nome: "Claude Code" },
  gemini: { integracao: "gemini", nome: "Gemini CLI" },
  codex: { integracao: "codex", nome: "Codex" },
  cursor: { integracao: "cursor-agent", nome: "Cursor" },
};

await comando(async (args) => {
  const agente = AGENTES[args[0]];
  if (args.length !== 1 || !agente) {
    const lista = Object.entries(AGENTES).map(([chave, { nome }]) => `  ${chave.padEnd(8)} ${nome}`);
    throw new ErroDeUso(`Use: npm run agente -- <agente>\n\n${lista.join("\n")}`);
  }
  exigirUv();

  const antes = resumoDoAgentsMd();
  // O Spec Kit não instala por cima um preset que já existe: sem remover, o segundo agente ficaria sem as regras do curso.
  if (existsSync(join(RAIZ, ".specify", "presets", PRESET))) specify("preset", "remove", PRESET);
  specify(
    "init", "--here", "--force", "--non-interactive", "--ignore-agent-tools",
    "--integration", agente.integracao, "--preset", join("ferramentas", `preset-${PRESET}`),
  );
  // A remoção tirou as regras dos agentes que o grupo já tinha; `integration use` as devolve, um agente por vez.
  const outros = agentesInstalados().filter((nome) => nome !== agente.integracao);
  if (outros.length) for (const nome of [...outros, agente.integracao]) specify("integration", "use", nome);
  if (!existsSync(join(RAIZ, ".specify", "presets", PRESET, "preset.yml"))) {
    throw new ErroDeUso("O Spec Kit entrou sem o preset do curso. Veja o aviso acima e rode o comando de novo.");
  }
  copiarModelos();
  if (resumoDoAgentsMd() !== antes) throw new ErroDeUso("O AGENTS.md mudou na instalação. Desfaça com: git checkout AGENTS.md");

  console.log(`
Pronto para o ${agente.nome}. Abra o agente na raiz do projeto e use, nesta ordem (atividade 08):
  speckit specify   a spec, a partir de um caso de uso
  speckit plan      o plano
  speckit tasks     as tarefas
Digite / no chat do agente para ver o nome exato de cada comando. Leia e aprove cada arquivo antes do comando seguinte.
Faça o commit do que foi criado: os comandos passam a valer para quem clonar o projeto.`);
});

function specify(...args) {
  const { status } = spawnSync("uvx", ["--from", SPEC_KIT, "specify", ...args], {
    cwd: RAIZ,
    stdio: "inherit",
    env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (status !== 0) throw new ErroDeUso("O Spec Kit não foi instalado. Confira a conexão com a internet e a mensagem acima.");
}

/** Para ler os modelos de dentro do preset, os scripts do Spec Kit pedem Python com PyYAML. Desta pasta, eles leem direto. */
function copiarModelos() {
  const destino = join(RAIZ, ".specify", "templates", "overrides");
  mkdirSync(destino, { recursive: true });
  for (const nome of ["spec-template.md", "plan-template.md", "tasks-template.md"]) {
    copyFileSync(join(RAIZ, "ferramentas", `preset-${PRESET}`, "templates", nome), join(destino, nome));
  }
}

function agentesInstalados() {
  const arquivo = join(RAIZ, ".specify", "integration.json");
  return JSON.parse(readFileSync(arquivo, "utf8")).installed_integrations ?? [];
}

function exigirUv() {
  if (spawnSync("uvx", ["--version"], { stdio: "ignore" }).status === 0) return;
  const instalar =
    process.platform === "win32"
      ? "winget install astral-sh.uv"
      : "curl -LsSf https://astral.sh/uv/install.sh | sh";
  throw new ErroDeUso(`Falta o uv, que instala o Spec Kit. Rode:\n  ${instalar}\nFeche e abra o terminal, e rode este comando de novo.`);
}

function resumoDoAgentsMd() {
  const arquivo = join(RAIZ, "AGENTS.md");
  return existsSync(arquivo) ? createHash("sha256").update(readFileSync(arquivo)).digest("hex") : null;
}
