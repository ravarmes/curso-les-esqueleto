# 08 · Elaborar o diagrama de classes

**De quem é:** o botão **Gerar Classes** faz o começo; você completa; a pessoa confere. **Escreve em:** `docs/case/`, só `classDiagram`. **Leia:**
`docs/dominio.md`, `docs/requisitos/requisitos.md` e os `spec.md`.

## Elaborar

No IACASE, a pessoa clica em **Gerar Classes**, em *Diagrama de Classes UML*: uma classe por conceito, com os atributos que vieram do dicionário de campos e as
linhas do modelo conceitual. `classDiagram` está vazio? Pare e peça isso; se ela diz que já clicou, o IACASE está sem a pasta deste repositório (*Mudar o projeto do IACASE*, no `LEIA-ME.md`). **Complete** o que o botão não faz, em todos os contextos de uma vez:

- **Categoria**: `aggregate root` (a entrada do grupo, que garante as regras que valem juntas), `entity` (tem id e ciclo de vida) ou `value object` (sem id, comparado pelo
  valor). A entidade diz a sua raiz em `aggregateId`. Agregado pequeno: só o que uma regra obriga a conferir junto.
- **Objetos de valor**: dinheiro, documento e código com regra viram classe, uma por contexto que os usa, e o atributo passa a ter o tipo dela.
- **Métodos**: um para cada transição de estado e para cada regra que a raiz garante. Nada de `get` e `set`.
- **Só o que esta entrega usa.** Classe, método e atributo que servem apenas a requisito com *Fica para depois* (`postponed`) entram quando ele entrar.
- **Como a pessoa chama o registro**: número, placa, matrícula, código de barras. O balcão o acha por esse atributo: ele existe em cada raiz que alguém procura?
- **Quem fez e quando** fica na trilha de auditoria, que grava sozinha. Só vira atributo o que uma regra ou uma tela do sistema usa.
- **Atributo que se calcula**: a tela mostra o que a classe calcula ou busca em outra. Esse não se guarda: aponte-o à pessoa.

E acerte as linhas. Isto você muda sem perguntar, e conta no fim:

- **No mesmo agregado**: linha `association`, e a parte não guarda o id da raiz.
- **Com outro agregado do mesmo contexto**: a classe guarda o id (`exemplarId`), e a linha é `reference`, dela até a raiz do outro.
- **Com outro contexto**: só o id, **sem linha**. A linha do modelo conceitual que atravessa contextos sai daqui.
- Raiz e entidade começam com `id: String`.
- A mesma classe em dois contextos: aponte para ela com o contexto, como `Aquisição/Dinheiro`.

```json
{
  "nodes": [
    { "label": "Aluno", "context": "Circulação", "category": "aggregate root", "attributes": ["id: String", "matricula: Matricula"], "methods": ["tomarEmprestado(exemplarId: String): void"] },
    { "label": "Emprestimo", "context": "Circulação", "category": "entity", "aggregateId": "Aluno", "attributes": ["id: String", "exemplarId: String", "dataPrevista: Date"], "methods": ["renovar(): void"] }
  ],
  "edges": [
    { "sourceNodeId": "Aluno", "targetNodeId": "Emprestimo", "type": "association", "sourceMultiplicity": "1", "targetMultiplicity": "*" },
    { "sourceNodeId": "Emprestimo", "targetNodeId": "Exemplar", "type": "reference", "sourceMultiplicity": "*", "targetMultiplicity": "1" }
  ]
}
```

Rode `npm run case` e `npm run specs`. Na resposta, junto do resto: cada `RN-nn` que não tem método, e onde ela se garante: na consulta, no banco, na permissão ou no
contexto vizinho. Achou um buraco num caso de uso? Ele se conserta na atividade 07. E diga que a lista *Mostrar*, acima do desenho, deixa um contexto só na tela.

## Conferir

Procure, nesta ordem: regra que precisa de dados de dois agregados ao mesmo tempo; raiz que não garante nenhuma regra e podia ser entidade de outra; `id` de
outro agregado sem a linha tracejada; linha entre contextos; atributo que se calcula; transição de estado sem método; registro sem o atributo pelo qual a pessoa o acha; valor com regra ainda como
`String`. Traga até cinco pontos, com a classe e a regra. A raiz sem regra é uma pergunta: ela pode existir só para que o agregado vizinho não carregue coisa demais.

## Pronta quando

Toda classe tem contexto e categoria, toda entidade tem a sua raiz, e a pessoa sabe dizer que regra cada raiz garante, ou por que uma raiz sem regra é raiz. Ela respondeu
a cada ponto da conferência.
