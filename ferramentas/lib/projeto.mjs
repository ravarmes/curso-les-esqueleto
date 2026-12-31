// O que os comandos têm em comum: onde fica o projeto, como rodar um programa e como gravar arquivos sem deixar
// nada pela metade.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

// Com o nome que ela tem no disco: o Windows aceita `c:\` por `C:\`, e o Vitest, não.
export const RAIZ = realpathSync.native(resolve(import.meta.dirname, "../.."));
/** Fica aqui, e não em banco.mjs, para o remover:exemplo rodar antes do npm install. */
export const MODELO_DO_BANCO = "docs/analise/banco.md";

/** Erro que o aluno pode resolver: sai só a mensagem, sem a pilha do Node. */
export class ErroDeUso extends Error {}

/** Roda o corpo de um comando e transforma o erro de uso em mensagem e código de saída. */
export async function comando(corpo) {
  try {
    process.exitCode = (await corpo(process.argv.slice(2))) ?? 0;
  } catch (error) {
    console.error(error instanceof ErroDeUso ? `\n${error.message}\n` : error);
    process.exitCode = 1;
  }
}

/**
 * A opção veio no comando? No PowerShell, `npm run x -- --opcao` perde o `--`, e a opção vai para o npm, que a repassa
 * numa variável de ambiente.
 */
export function temOpcao(args, nome, env = process.env) {
  return args.includes(`--${nome}`) || env[`npm_config_${nome.replaceAll("-", "_")}`] === "true";
}

/** Este arquivo é o que o Node foi chamado para rodar? A pasta do projeto pode ser um atalho para outra. */
export function ehOComando(arquivo) {
  return Boolean(process.argv[1]) && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(arquivo);
}

/** O arquivo JavaScript de um programa instalado no projeto, para rodar com o próprio Node em qualquer sistema. */
export function programa(pacote, nome = pacote, raiz = RAIZ) {
  const pasta = join(raiz, "node_modules", pacote);
  if (!existsSync(pasta)) {
    throw new ErroDeUso(`O pacote ${pacote} não está instalado. Rode \`npm install\` na raiz do projeto.`);
  }
  const { bin } = JSON.parse(readFileSync(join(pasta, "package.json"), "utf8"));
  return join(pasta, typeof bin === "string" ? bin : bin[nome]);
}

/** Roda `node <args>` na raiz. Com `mostrar`, a saída vai direto para o terminal; sem, volta em `saida`. */
export function rodar(args, { mostrar = false, env = {}, raiz = RAIZ } = {}) {
  return executar(process.execPath, args, { mostrar, env, raiz });
}

export function rodarNpm(args, opcoes = {}) {
  const cli = process.env.npm_execpath;
  if (cli && /npm-cli\.c?js$/.test(cli)) return rodar([cli, ...args], opcoes);
  // Chamado sem o npm (`node ferramentas/…`): no Windows, o npm é um .cmd e precisa do shell. Os argumentos são fixos.
  return executar(["npm", ...args].join(" "), [], { ...opcoes, shell: true });
}

function executar(arquivo, args, { mostrar = false, env = {}, raiz = RAIZ, shell = false }) {
  return new Promise((resolver, rejeitar) => {
    const processo = spawn(arquivo, args, {
      cwd: raiz,
      shell,
      stdio: mostrar ? "inherit" : ["ignore", "pipe", "pipe"],
      env: { ...process.env, ...(mostrar ? {} : { NO_COLOR: "1", FORCE_COLOR: "0" }), ...env },
    });
    let saida = "";
    processo.stdout?.setEncoding("utf8").on("data", (parte) => (saida += parte));
    processo.stderr?.setEncoding("utf8").on("data", (parte) => (saida += parte));
    processo.on("error", rejeitar);
    processo.on("close", (codigo) => resolver({ codigo: codigo ?? 1, saida }));
  });
}

/**
 * Junta criações e edições e só grava no fim. Se algo já existe, nada é escrito; se uma gravação falha no meio, o que
 * já foi escrito volta atrás.
 */
export class Mudancas {
  #raiz;
  #criar = new Map();
  #editar = new Map();

  constructor(raiz = RAIZ) {
    this.#raiz = raiz;
  }

  criar(caminho, texto) {
    if (existsSync(join(this.#raiz, caminho))) {
      throw new ErroDeUso(`${caminho} já existe, e nenhum comando sobrescreve arquivo seu. Nada foi alterado.`);
    }
    this.#criar.set(caminho, texto);
  }

  /** `mudar` recebe o texto atual e devolve o novo. Várias edições do mesmo arquivo se somam. */
  editar(caminho, mudar) {
    const atual = this.#editar.get(caminho) ?? this.#ler(caminho);
    this.#editar.set(caminho, { antes: atual.antes, depois: mudar(atual.depois) });
  }

  gravar() {
    const desfazer = [];
    try {
      for (const [caminho, texto] of this.#criar) {
        const destino = join(this.#raiz, caminho);
        mkdirSync(dirname(destino), { recursive: true });
        writeFileSync(destino, texto, { flag: "wx" });
        desfazer.push(() => rmSync(destino));
      }
      for (const [caminho, { antes, depois }] of this.#editar) {
        if (antes === depois) continue;
        const destino = join(this.#raiz, caminho);
        writeFileSync(destino, depois);
        desfazer.push(() => writeFileSync(destino, antes));
      }
    } catch (error) {
      for (const passo of desfazer.reverse()) passo();
      throw error;
    }
    return { criados: [...this.#criar.keys()], editados: [...this.#editar].filter(([, { antes, depois }]) => antes !== depois).map(([caminho]) => caminho) };
  }

  #ler(caminho) {
    const arquivo = join(this.#raiz, caminho);
    if (!existsSync(arquivo)) throw new ErroDeUso(`Não encontrei ${caminho}. Nada foi alterado.`);
    const texto = readFileSync(arquivo, "utf8");
    return { antes: texto, depois: texto };
  }
}

export function mostrarMudancas({ criados, editados }) {
  for (const caminho of criados) console.log(`  criado   ${caminho}`);
  for (const caminho of editados) console.log(`  editado  ${caminho}`);
}

/** O caminho a partir da raiz, com barra normal também no Windows. */
export function relativo(caminho, raiz = RAIZ) {
  return relative(raiz, caminho).replaceAll("\\", "/");
}
