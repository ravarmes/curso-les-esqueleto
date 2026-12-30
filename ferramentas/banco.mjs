// npm run banco: aplica as migrations num banco vazio, em memória, e escreve docs/analise/banco.md, o modelo do banco de cada módulo.
// Rode depois de escrever uma migration (atividade 07).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openMigratedDatabase } from "@projeto/core";
import { escreverBanco, GERADO_DAS_MIGRATIONS, lerTabelas } from "./lib/banco.mjs";
import { comando, ErroDeUso, MODELO_DO_BANCO, RAIZ } from "./lib/projeto.mjs";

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
    const { texto, avisos } = escreverBanco(await lerTabelas(banco.db));
    const novo = atual?.includes("\r\n") ? texto.replaceAll("\n", "\r\n") : texto;
    if (novo === atual) console.log(`${MODELO_DO_BANCO} já diz o mesmo que as migrations.`);
    else {
      writeFileSync(destino, novo);
      console.log(`  escrito  ${MODELO_DO_BANCO}`);
    }
    for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  } finally {
    await banco.close();
  }
});
