# 04 · Identificar regras de negócio e requisitos não funcionais

**De quem é:** da pessoa, as regras que ela conhece; sua, a busca do que falta. **Escreve em:** `docs/case/`, só `requirementsDoc` e as perguntas. **Leia:**
`docs/requisitos/descricao.md` e `docs/requisitos/requisitos.md`.

## Elaborar

A lista de regras está vazia? Pare e peça que ela escreva as três que já conhece, no IACASE, em *Documento de Requisitos*, seção 4: é por elas que você
sabe o que ela já entendeu do negócio. Ela diz que já escreveu? O IACASE está sem a pasta deste repositório: *Mudar o projeto do IACASE*, no `LEIA-ME.md`.

Escreva o que falta em `businessRules` e em `supplementaryRequirements`, e o número de cada um nos requisitos em que ele pesa: `businessRuleIds` e
`supplementaryIds`.

- **Onde procurar**: em cada requisito, pergunte quem pode, quanto no máximo, até quando, em que situação não se pode, como se calcula e o que acontece
  depois. O que a descrição não responde vira proposta a confirmar.
- **A conta de quem entra no sistema.** Como cada papel ganha a sua, e quem a desfaz? Nenhum requisito diz? Pergunte ao cliente e aponte o requisito que falta: sem
  ele, a pessoa tem o papel e não consegue entrar.
- **Regra**: uma frase, com o valor que a torna testável. Se ela valeria com fichas de papel, é regra de negócio; se fala do sistema, é requisito não
  funcional.
- **De onde veio**: `source` diz `Descrição do projeto`, `Resposta do cliente` ou, no que você supôs, `A confirmar: ` e a pergunta. A mesma pergunta entra em `questions`, em
  `systemDescription`, com o número da regra. O `npm run case` lista todas elas.
- **A resposta que ainda é dúvida continua dúvida.** O cliente respondeu com *acho que*, *não sei* ou *A confirmar*? A regra que sai dela também leva `A confirmar: `.
- **Requisito não funcional**: sempre com a medida que o confere. O número que ninguém deu é proposta sua: escreva `(A confirmar)` ao lado dele, na própria medida, e
  só tire quando o cliente responder àquele número. Ou `appliesToAll: true`, ou citado em `supplementaryIds` de algum requisito.
- **No máximo dez regras e cinco não funcionais por pedido**, as que mais mudam o sistema primeiro. A pessoa leva cada uma ao cliente.
- **Requisito novo não entra.** A regra que pede um requisito que não existe vai para o fim da sua resposta.
- **Procure o caso em que duas regras mandam coisas opostas.** Junte as que valem para o mesmo requisito e imagine um caso que caia nas duas: *a reserva vence em três
  dias* e *a biblioteca não funciona no sábado*, num aviso de sexta. Mostre o caso e pergunte qual vale. As duas ficam como estão até ela responder.

```json
{
  "requirementsDoc": {
    "businessRules": [
      { "id": "RN-02", "type": "Restrição", "statement": "Cada aluno pode manter no máximo 3 empréstimos ativos.", "source": "Descrição do projeto" },
      { "id": "RN-07", "type": "Restrição", "statement": "Empréstimo atrasado não pode ser renovado.", "source": "A confirmar: quem está em atraso pode renovar?" }
    ],
    "supplementaryRequirements": [
      { "id": "RNF01", "category": "Desempenho", "name": "Tempo de resposta da consulta", "description": "A consulta de obras responde em até 1 segundo.", "measure": "Com 1.000 obras, 95% das consultas respondem nesse tempo.", "appliesToAll": true }
    ],
    "functionalCategories": [
      { "name": "Processos de Negócio", "requirements": [{ "name": "Inserir Empréstimo", "businessRuleIds": ["RN-02"] }] }
    ]
  }
}
```

O exemplo mostra o formato. No arquivo, as categorias e os requisitos já estão lá: acrescente só os números das regras.

| Campo | O que se aceita |
|---|---|
| `type` da regra | `Fato`, `Restrição`, `Ativador de ação`, `Inferência`, `Cálculo` |
| `category` do não funcional | `Usabilidade`, `Confiabilidade`, `Desempenho`, `Configurabilidade`, `Segurança`, `Implementação`, `Interface`, `Empacotamento`, `Legal` |


Rode `npm run case` e `npm run specs`.

## Conferir

Procure, nesta ordem: regra sem valor que alguém possa testar; o caso em que duas regras mandam coisas opostas; regra que nenhum requisito cita; requisito de processo sem nenhuma
regra; requisito não funcional sem medida; regra que é só um jeito de construir. Traga até cinco pontos.

## Pronta quando

Cada processo tem as suas regras, cada requisito não funcional tem uma medida, e a pessoa levou ao cliente o que está `A confirmar`.
