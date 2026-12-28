// npm run specs: escreve em specs/ os casos de uso do VargasCode CASE, um spec.md por contexto (fim da atividade 04 e atividade 08).
import { comando } from "./lib/projeto.mjs";
import { gerarSpecs } from "./lib/specs.mjs";

await comando(async () => {
  const { escritas, avisos, deFora } = gerarSpecs();
  for (const caminho of escritas) console.log(`  escrito  ${caminho}`);
  if (escritas.length === 0) console.log(deFora > 0 ? "Nada foi escrito. Veja abaixo o que falta no CASE." : "Nada a escrever: as specs já dizem o mesmo que o CASE.");
  if (avisos.length > 0) console.log("");
  for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  if (escritas.length > 0) console.log("\nLeia o que mudou e faça o commit das specs junto com o JSON do CASE.");
});
