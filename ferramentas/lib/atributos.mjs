// O que as classes guardam tem lugar no banco? A conta usa só o projeto do VargasCode IACASE, sem abrir banco nenhum: o npm run atividade a faz
// antes mesmo do npm install. Quem usa: npm run atividade e npm run banco.
import { emKebab } from "./nomes.mjs";

/**
 * Os atributos das classes que não têm coluna na tabela da classe, pelas palavras do nome: `valor` é `valor_centavos`, e a lista de valores é
 * uma tabela filha. É uma pergunta, e não um erro, porque o nome pode ser outro; menos no `id` de outra classe (`ehId`), que tem um nome só.
 * O IACASE faz a mesma conta em Modelo do Banco.
 */
export function atributosSemColuna({ classDiagram, databaseModel }) {
  const tabelas = databaseModel?.tables ?? [];
  const classes = (classDiagram?.nodes ?? []).filter(({ type }) => type === "uml_class");
  const maes = new Map((classDiagram?.edges ?? []).filter(({ type }) => type === "generalization").map(({ sourceNodeId, targetNodeId }) => [sourceNodeId, targetNodeId]));
  const ehDoContexto = (tabela, contexto) => [tabela.context, tabela.schema].some((nome) => nome && palavrasDe(nome).join() === palavrasDe(contexto).join());
  const peloNome = (classe, vistas = new Set()) => {
    if (!classe || vistas.has(classe.id)) return undefined;
    const propria = tabelas.find((tabela) => ehDoContexto(tabela, classe.context) && temONome(tabela.name, classe.label));
    return propria ?? peloNome(classes.find(({ id }) => id === maes.get(classe.id)), vistas.add(classe.id));
  };
  const lugar = new Map(classes.map((classe) => [classe.id, peloNome(classe)]));
  // Uma classe e uma tabela que sobram no mesmo contexto são a mesma coisa com dois nomes: `Aviso` e `envios`
  for (const schema of new Set(tabelas.map((tabela) => tabela.schema))) {
    const ocupadas = new Set(lugar.values());
    const livres = tabelas.filter((tabela) => tabela.schema === schema && !ocupadas.has(tabela) && tabela.columns.some(({ name, primaryKey }) => primaryKey && name === "id"));
    const semTabela = classes.filter(({ id, category, context }) =>
      ["aggregate root", "entity"].includes(category) && !lugar.get(id) && tabelas.some((tabela) => tabela.schema === schema && ehDoContexto(tabela, context)));
    if (livres.length === 1 && semTabela.length === 1) lugar.set(semTabela[0].id, livres[0]);
  }
  return classes.flatMap((classe) => {
    const tabela = lugar.get(classe.id);
    if (!tabela) return [];
    const noSchema = tabelas.filter((outra) => outra.schema === tabela.schema && outra !== tabela);
    return (classe.attributes ?? [])
      .filter(({ name, type = "" }) => {
        // Na UML, a barra diz que o valor é calculado
        const palavras = palavrasDe(name);
        if (palavras.length === 0 || name.trim().startsWith("/")) return false;
        if (ehIdDeOutra(palavras)) return !tabela.columns.some((coluna) => palavrasDe(coluna.name).join() === palavras.join());
        const tipo = type.replaceAll(/\[\]|^(?:List|Set|Array)<|>$/g, "").trim();
        const valor = classes.find((outra) => outra.category === "value object" && outra.label === tipo && outra.context === classe.context);
        const temColuna = (texto) => tabela.columns.some((coluna) => combinam(texto, coluna.name));
        const temTabela = (texto) => noSchema.some((outra) => combinam(texto, outra.name));
        return !temColuna(name) && !(valor?.attributes ?? []).some((dentro) => temColuna(dentro.name)) && !temTabela(name) && !temTabela(tipo);
      })
      .map(({ name }) => ({ classe: classe.label, atributo: name, tabela: `${tabela.schema}.${tabela.name}`, ehId: ehIdDeOutra(palavrasDe(name)) }));
  });
}

const DE_LIGACAO = new Set(["a", "o", "as", "os", "da", "de", "do", "das", "dos", "e", "em", "na", "no", "por", "para"]);
/** `comoOClienteRespondeu` tem quatro palavras, e o `O` é uma delas. */
const palavrasDe = (nome) => (emKebab(String(nome ?? "").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2"), Infinity) ?? "").split("-").filter(Boolean);
const ehIdDeOutra = (palavras) => palavras.length > 1 && palavras.at(-1) === "id";
const saoIguais = (a, b) => pluraisDe(a).includes(b) || pluraisDe(b).includes(a);
const temONome = (tabela, classe) => {
  const [da, dela] = [palavrasDe(tabela), palavrasDe(classe)];
  return da.length === dela.length && dela.every((palavra, i) => saoIguais(palavra, da[i]));
};
/** Um dos nomes tem de ter todas as palavras do outro. A coluna `id` é da própria tabela: não guarda o `idObra` nem os `exemplarIds`. */
function combinam(a, b) {
  const [poucas, muitas] = [a, b].map((nome) => palavrasDe(nome).filter((palavra) => !DE_LIGACAO.has(palavra))).sort((x, y) => x.length - y.length);
  if (poucas.join() === "id" && muitas.length > 1) return false;
  return poucas.length > 0 && poucas.every((palavra) => muitas.some((outra) => saoIguais(palavra, outra)));
}

/** obra → obras, exemplar → exemplares, item → itens, avaliacao → avaliacoes, animal → animais, perfil → perfis. */
export const pluraisDe = (palavra) => [
  palavra, `${palavra}s`, `${palavra}es`, palavra.replace(/m$/, "ns"), palavra.replace(/ao$/, "oes"), palavra.replace(/l$/, "is"), palavra.replace(/il$/, "is"),
];
