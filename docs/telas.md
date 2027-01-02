# As telas

Como desenhar, escrever e testar uma tela deste sistema. O agente de IA lê este arquivo antes de cada tela, e quem revisa confere por ele.

As regras têm duas fontes, citadas pelo número:

- **H1 a H10**: as [10 heurísticas de usabilidade](https://www.nngroup.com/articles/ten-usability-heuristics/) de Jakob Nielsen.
- **WCAG**: as [Diretrizes de Acessibilidade para Conteúdo Web 2.2](https://www.w3.org/Translations/WCAG22-pt-BR/), do W3C, até o nível AA.

## 1. De onde sai cada parte

A tela não inventa nada: tudo o que ela mostra já foi decidido antes.

| Na tela | De onde sai |
|---|---|
| Quem a vê | o **Ator** do caso de uso, em `specs/` |
| Os campos, e o que é obrigatório, filtro, coluna ou total | os **Campos** do requisito, em `docs/requisitos/requisitos.md`: os mesmos do protótipo do VargasCode IACASE |
| Os passos e os botões | o **Fluxo principal** |
| Os avisos de recusa | os **Fluxos alternativos**; o texto é o que a API manda |
| As situações, como "Em atraso" | os estados de `docs/dominio.md` |
| As palavras | o glossário do `AGENTS.md` |
| Os nomes que vão no pedido e vêm na resposta | o contrato, em `packages/contract/` |

Um conceito tem campos de vários casos de uso, e o protótipo mostra todos: a tela usa só os do caso de uso dela. Falta um campo no contrato? Pare e diga: o
contrato muda primeiro, em `contracts/`. A tela não calcula o que a API deveria responder.

## 2. Que tela fazer

| O caso de uso | A tela |
|---|---|
| Insere algo: um empréstimo, uma obra | um formulário, com o resultado na mesma página |
| Visualiza ou consulta | os filtros em cima, a tabela embaixo e os detalhes ao escolher uma linha. Há um total? Ele vem acima da tabela, à vista sem rolar |
| Cancela, encerra ou exclui | um botão na linha ou nos detalhes e, na própria página, um segundo passo que diz o que se perde |
| Mantém um cadastro | a consulta, com um botão que abre o formulário para inserir e, em cada linha, os de alterar e excluir |
| Emite um relatório | os filtros e uma tabela com a linha de totais |

Cada tela é um arquivo em `apps/web/src/paginas/` e entra no `App.tsx`. Dois casos de uso que a mesma pessoa faz em seguida, como inserir o
empréstimo e inserir a devolução, podem dividir a página.

## 3. As regras

| Regra | Neste esqueleto | Fonte |
|---|---|---|
| Todo campo tem rótulo visível. O opcional se diz opcional, e o formato aparece antes do erro | `<Campo rotulo="ISBN (opcional)" dica="Com ou sem hífens." … />` | H5, H6; WCAG 1.3.1, 3.3.2 |
| O erro de um campo aparece no campo, e o foco vai para ele | `erro={falha.campos["isbn"]}`; quem leva o foco é o `useEnvio` | H9; WCAG 3.3.1 |
| A recusa da regra de negócio traz o motivo que a API mandou, e a tela não repete a regra. Se for sobre um campo da tela, como o ISBN repetido, aparece nesse campo; se não, num aviso logo acima do botão, que recebe o foco: a recusa fora da vista é como se não existisse | `<Aviso texto={falha.geral} />`, dentro do formulário; no campo, `useEnvio([…], { "isbn-ja-cadastrado": "isbn" })` | H9; WCAG 3.3.3, 4.1.3 |
| O que a pessoa digitou continua lá depois da recusa | `formulario.reset()` só depois do sucesso | H9 |
| O formulário que se usa várias vezes seguidas, como o do balcão, devolve o foco ao primeiro campo depois de gravar | `.focus()` nele, junto do `reset()` | H7; WCAG 2.4.3 |
| Quando a tela preenche um campo, como na busca por nome, a mensagem dele e o aviso da recusa anterior somem | `limpar("matricula")`, do `useEnvio` | H1, H9 |
| Enquanto a API não responde, o botão diz isso e não aceita outro clique | `disabled={enviando}` e "Inserindo…" | H1, H5 |
| O resultado é anunciado, com o dado de que a pessoa precisa, como a data de devolução | `<div role="status">{resultado && …}</div>`: a região já está na página, vazia, e só o conteúdo entra depois. Ele some quando a pessoa começa outra coisa, como trocar o cliente: o resultado de um não pode ficar em cima da lista do outro | H1; WCAG 4.1.3 |
| Quando a pessoa refaz a consulta, com outro filtro ou outro cliente, só a última resposta vale: a atrasada não pode trocar a tela | `useConsulta`: `enviar(() => consultar(() => listarCarros(clienteId)))`; `esquecer()`, ao trocar o cliente. A busca tem um `useEnvio` só dela: com um só, procurar desabilita o botão de gravar | H1 |
| A lista sem nada diz que não há nada e qual é o próximo passo | `<p className="vazio">` | H1 |
| O botão diz o que faz: "Inserir empréstimo", e não "OK". A palavra do balcão, "Registrar empréstimo", também serve: escolha uma e use em todas as telas. Só um por formulário é o principal | `className="secundario"` nos outros | H2, H4, H8 |
| O que não se desfaz pede confirmação | o segundo passo da seção 2 | H3, H5; WCAG 3.3.4 |
| O papel que nunca pode fazer aquilo não vê o botão. Quando quem impede é a regra, o botão fica, e a API diz o motivo | `principal.role` | H5, H9 |
| Data, dinheiro e situação aparecem como as pessoas escrevem: 28/12/2026, R$ 7,00, "Recebido em parte" | `dia` e `dataEHora`, de `datas.ts`; `reais` e `centavos`, de `dinheiro.ts` | H2 |
| *Lista com busca* tem um campo de busca acima da lista, e a lista mostra tudo o que existe | `<ListaComBusca …>`, com `todasAsPaginas`, de `api/paginas.ts`; a que não cabe na tela, como a de alunos, com `aoBuscar` e `buscando`. Depois de gravar, volte o `valor` a `""`: o `reset()` não a limpa | H6, H7 |
| O que se repete, como cada item de um pedido, é um grupo com título, e cada um tem o botão de remover com o número dele. O grupo acrescentado recebe o foco | `<fieldset>` com `<legend>`; `autoFocus` no primeiro campo; `limpar()`, do `useEnvio`, ao remover | H7; WCAG 1.3.1, 2.4.3 |
| Tudo funciona pelo teclado, na ordem em que se lê, com o foco visível | `<button>`, `<a>`, `<select>`; nunca um `<div onClick>` | WCAG 2.1.1, 2.4.3, 2.4.7 |
| A cor nunca diz algo sozinha, e o contraste é de 4,5:1 no texto e de 3:1 na borda dos campos | a situação sempre por escrito; as cores do `estilo.css`, já conferidas | WCAG 1.4.1, 1.4.3, 1.4.11 |
| A tela cabe em 320 px de largura, e todo botão tem pelo menos 24 × 24 px | `className="colunas"`; a tabela larga rola dentro de `<div className="tabela">`. A curta, como os itens de um pedido, leva `className="empilha"` e o nome da coluna em `data-rotulo`: o total nunca depende de rolar para o lado | WCAG 1.4.10, 2.5.8 |

A tabela de dados leva `<caption>` com o nome dela e `<th scope="col">` em cada coluna (WCAG 1.3.1). Número e dinheiro ficam à direita, com
`className="numero"`.

## 4. O teste da tela

Cada tela tem um teste ao lado dela, como `Login.test.tsx`. Ele usa a [Testing Library](https://testing-library.com/docs/guiding-principles/), que
faz o teste usar a tela como uma pessoa usaria.

- A primeira linha é `// @vitest-environment jsdom`: um navegador simulado, dentro do Node.
- Procure pelo papel e pelo texto (`getByRole`, `getByLabelText`), e nunca por classe de CSS. Se o teste não acha o campo pelo rótulo, o leitor de
  tela também não acha.
- Confira o pedido, com os nomes do contrato; o resultado; um erro de campo; cada recusa do caso de uso; e o que vê quem não pode fazer.
- A consulta que se refaz tem o teste da resposta atrasada: `segura` e `seguraRecusa`, da API de mentira, só respondem quando o teste manda.
- O `describe` cita a spec, e o nome do teste, o critério.
- Importe `apps/web/src/testing/api.ts` em todo teste de tela. Ele troca a rede, limpa a página entre um teste e outro e acusa o pedido que o
  teste não previu.

A rede é de mentira (`apiDeMentira`). Por isso o teste da tela **não prova a regra**, que tem o teste dela na fatia,
**nem a integração**, que se confere no navegador. O `npm run verificar` avisa quando só a tela cita um critério: está certo se ele existe apenas na
tela, como "a data aparece como dia, mês e ano".

## 5. Antes de dizer que a tela está pronta

Com `npm run dev` em um terminal e `npm run dev:web` em outro, abra o navegador e confira:

1. o fluxo principal, do começo ao fim, com a API de verdade;
2. cada recusa, com uma situação de `apps/api-node/src/dados-de-teste.ts`: ela aparece sem rolar a página?
3. a tela sem nenhum dado e enquanto carrega;
4. o fluxo principal só com o teclado: *Tab* e *Enter*, na ordem em que se lê, sem voltar atrás;
5. a janela estreita, como a de um celular.

## 6. Quer outra aparência?

Estas telas são simples de propósito, e podem mudar depois sem mexer na API.

- **Cores e letra**: são as variáveis do começo de `apps/web/src/estilo.css`. Trocou uma cor? Confira o contraste de novo.
- **Uma biblioteca de componentes**: é dependência nova, e pede uma ADR. Troque o que há em `componentes/`. Os testes continuam valendo, porque procuram
  pelo rótulo e pelo texto.
- **Outra stack ou outro repositório**: as seções 1 e 2 e as regras valem do mesmo jeito; só muda a coluna "Neste esqueleto". O `README.md` diz
  como ligar um front de fora à API.
