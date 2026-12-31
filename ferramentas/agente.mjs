// npm run agente -- <agente>: opcional, para quem já usa o Spec Kit. Instala os comandos dele com o preset do curso, que apontam para os roteiros de
// docs/agente/. As frases das atividades funcionam sem isto.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { comando, ErroDeUso, RAIZ } from "./lib/projeto.mjs";

// A versão é fixa, para a equipe inteira ter os mesmos comandos.
const SPEC_KIT = "git+https://github.com/github/spec-kit.git@v1.5.1";
const PRESET = "les";

const AGENTES = {
  copilot: { integracao: "copilot", nome: "GitHub Copilot", prefixo: "/speckit-" },
  claude: { integracao: "claude", nome: "Claude Code", prefixo: "/speckit-" },
  gemini: { integracao: "gemini", nome: "Gemini CLI", prefixo: "/speckit." },
  codex: { integracao: "codex", nome: "Codex", prefixo: "$speckit-" },
  cursor: { integracao: "cursor-agent", nome: "Cursor", prefixo: "/speckit-" },
};

await comando(async (args) => {
  const agente = AGENTES[args[0]];
  if (args.length !== 1 || !agente) {
    const lista = Object.entries(AGENTES).map(([chave, { nome }]) => `  ${chave.padEnd(8)} ${nome}`);
    throw new ErroDeUso(`Use: npm run agente -- <agente>\n\n${lista.join("\n")}`);
  }
  exigirUv();

  console.log("Instalando o Spec Kit com as regras do curso (na primeira vez, leva um minuto)...");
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
    throw new ErroDeUso("O Spec Kit entrou sem o preset do curso. Rode o comando de novo.");
  }
  copiarModelos();
  if (resumoDoAgentsMd() !== antes) throw new ErroDeUso("O AGENTS.md mudou na instalação. Desfaça com: git checkout AGENTS.md");

  const linha = (comandoDoSpecKit, exemplo, frase) => `  ${`${agente.prefixo}${comandoDoSpecKit} ${exemplo}`.padEnd(42)}${frase}`;
  console.log(`
Pronto para o ${agente.nome}. Estes comandos seguem os mesmos roteiros das frases do chat; use o que preferir:
${linha("specify", "UC01 Emprestar exemplar", "as perguntas da atividade 11")}
${linha("plan", "UC01", "o contrato e o plano da atividade 11")}
${linha("tasks", "UC01", "as tarefas da atividade 11")}
${linha("implement", "T002", "uma tarefa da atividade 12 ou da 13")}
O comando não aparece no chat? Feche o agente e abra de novo.
Faça o commit do que foi criado: os comandos passam a valer para quem clonar o projeto.`);
});

function specify(...args) {
  // A saída fica guardada: ela é em inglês e manda seguir um fluxo que não é o do curso. Só aparece se algo falha.
  const { status, stdout, stderr } = spawnSync("uvx", ["--from", SPEC_KIT, "specify", ...args], {
    cwd: RAIZ,
    encoding: "utf8",
    env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (status !== 0) throw new ErroDeUso(`${stdout ?? ""}${stderr ?? ""}\nO Spec Kit não foi instalado. Confira a conexão com a internet e a mensagem acima.`);
}

/** Para ler os modelos de dentro do preset, os scripts do Spec Kit pedem Python com PyYAML. Desta pasta, eles leem direto. */
function copiarModelos() {
  const destino = join(RAIZ, ".specify", "templates", "overrides");
  mkdirSync(destino, { recursive: true });
  for (const nome of ["spec-template.md"]) {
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
