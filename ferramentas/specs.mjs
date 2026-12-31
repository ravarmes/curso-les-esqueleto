// npm run specs: do projeto do VargasCode IACASE, escreve um spec.md por contexto e os documentos que as pessoas e o agente leem: requisitos,
// domínio, classes e três trechos do AGENTS.md. Rode depois de cada mudança no IACASE, da atividade 01 em diante.
import { comando } from "./lib/projeto.mjs";
import { gerarSpecs } from "./lib/specs.mjs";

await comando(async () => {
  const { lidos, escritas, documentos, avisos, deFora } = gerarSpecs();
  for (const caminho of lidos) console.log(`  lido     ${caminho}`);
  const gravados = [...documentos, ...escritas];
  for (const caminho of gravados) console.log(`  escrito  ${caminho}`);
  if (gravados.length === 0) console.log(deFora > 0 ? "Nada foi escrito. Veja abaixo o que falta no IACASE." : "Nada a escrever: as specs e os documentos já dizem o mesmo que o IACASE.");
  if (avisos.length > 0) console.log("");
  for (const aviso of avisos) console.log(`aviso: ${aviso}`);
  if (gravados.length > 0) console.log("\nLeia o que mudou com git diff e faça o commit desses arquivos junto com o JSON do IACASE.");
});
