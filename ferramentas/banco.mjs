// npm run banco: aplica as migrations num banco vazio, em memória, escreve docs/analise/banco.md, o modelo do banco de cada módulo, e leva as
// tabelas ao projeto do VargasCode IACASE, que as desenha em Modelo do Banco. Rode depois de escrever uma migration (atividade 10).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openMigratedDatabase } from "@projeto/core";
import { atributosSemColuna } from "./lib/atributos.mjs";
import { escreverBanco, GERADO_DAS_MIGRATIONS, lerTabelas, modeloParaOCase } from "./lib/banco.mjs";
import { EXEMPLO, jsonsDoCase, lerTexto } from "./lib/case.mjs";
import { comando, ErroDeUso, MODELO_DO_BANCO, RAIZ } from "./lib/projeto.mjs";
import { moduloDeCadaContexto } from "./lib/specs.mjs";

await comando(async () => {
  const destino = join(RAIZ, MODELO_DO_BANCO);
  const atual = existsSync(destino) ? readFileSync(destino, "utf8") : null;
  if (atual !== null && !atual.includes(GERADO_DAS_MIGRATIONS)) {
    throw new ErroDeUso(`${MODELO_DO_BANCO} não foi gerado por este comando, e ele não apaga o que você escreveu. Mude o nome do arquivo e rode de novo.`);
  }
  const banco = await openMigratedDatabase({ databaseUrl: "pglite://memory", migrationsDir: join(RAIZ, "contracts/db/migrations") }).catch((erro) => {
    throw new ErroDeUso(`As migrations não rodaram, e ${MODELO_DO_BANCO} ficou como estava:\n${erro.message}`);
  });
  try {
    const tabelas = await lerTabelas(banco.db);
    const { texto, avisos } = escreverBanco(tabelas);
    const novo = atual?.includes("\r\n") ? texto.replaceAll("\n", "\r\n") : texto;
    if (novo === atual) console.log(`${MODELO_DO_BANCO} já diz o mesmo que as migrations.`);
    else {
      writeFileSync(destino, novo);
      console.log(`  escrito  ${MODELO_DO_BANCO}`);
    }
    levarAoCase(tabelas);
    for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  } finally {
    await banco.close();
  }
});

/** O projeto do IACASE guarda as tabelas só para mostrá-las: quem manda é a migration. */
function levarAoCase(tabelas) {
  const arquivos = jsonsDoCase(RAIZ);
  const doAluno = arquivos.filter((arquivo) => arquivo !== EXEMPLO);
  if (doAluno.length > 1) {
    console.log(`aviso: há mais de um projeto em docs/case/, e o Modelo do Banco não foi levado a nenhum. Deixe um só.`);
    return;
  }
  const arquivo = doAluno[0] ?? arquivos[0];
  if (!arquivo) return;
  let projeto;
  try {
    projeto = JSON.parse(lerTexto(join(RAIZ, arquivo)));
  } catch {
    console.log(`aviso: ${arquivo} não é um JSON válido, e o Modelo do Banco dele ficou como estava.`);
    return;
  }
  const contextos = new Map([...moduloDeCadaContexto(RAIZ, projeto.domainModel?.contexts ?? [])].map(([nome, modulo]) => [modulo.replaceAll("-", "_"), nome]));
  const modelo = modeloParaOCase(tabelas, (schema) => contextos.get(schema));
  if (JSON.stringify(modelo) !== JSON.stringify(projeto.databaseModel)) {
    writeFileSync(join(RAIZ, arquivo), JSON.stringify({ ...projeto, updatedAt: new Date().toISOString(), databaseModel: modelo }, null, 2));
    console.log(`  escrito  ${arquivo}, o Modelo do Banco no VargasCode IACASE`);
  }
  for (const { classe, atributo, tabela, ehId } of atributosSemColuna({ ...projeto, databaseModel: modelo })) {
    console.log(`aviso: a classe ${classe} tem ${atributo}, e não achei a coluna em ${tabela}. ${ehId ? "Falta criar." : "Falta criar, ou ela tem outro nome?"}`);
  }
}
