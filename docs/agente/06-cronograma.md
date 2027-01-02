# 06 · Elaborar o cronograma

**De quem é:** da pessoa, no IACASE, em *Cronograma & Gantt*. **Leia:** `endDate`, `hoursPerWeek`, `scheduleTasks` e
`resources`, no projeto, e `docs/requisitos/requisitos.md`.

## Elaborar

É dela: só a equipe sabe quem pode, quanto e quando. Diga o caminho:

1. dizer para quando o sistema é, no projeto, e quantas horas por semana cada pessoa trabalha nele, em *Recursos & Custo/Hora*;
2. **Gerar Tarefas de Documentação** e **Gerar Tarefas por Requisitos**: uma por fatia, e cada operação é uma fatia (*Inserir Empréstimo*, *Visualizar Obra*);
3. dizer quem faz cada uma e em quantas horas, na própria tabela, e ver no *Relatório de Alocação de Recursos* se as horas de cada um cabem até a data. Não coube?
   Cortar agora, com o cliente: a tarefa sai, e o requisito fica marcado com **Fica para depois**;
4. pôr na frente o processo que é o coração do sistema e, depois, os que têm mais regras. O cadastro que eles usam pode vir depois: até lá, registros de teste.
   Entre dois cadastros, primeiro o que o outro escolhe numa lista: *Cliente* antes de *Carro*. E o *Visualizar* vem antes da fatia que começa por uma lista.

O IACASE calcula as datas: cada pessoa faz uma tarefa por vez, na ordem da lista, e nenhuma fatia começa antes do *Modelo do Banco*. Só a tarefa de prioridade
maior passa na frente da ordem. Predecessora à mão, só onde a
fatia espera a de **outra** pessoa.

Termine com: **Confira a atividade 06**.

## Conferir

Comece pelas horas. O projeto não tem `hoursPerWeek`? A tela está contando 40 por semana para cada pessoa: pergunte quantas são antes de falar em prazo ou em
folga. E pergunte se a data final do projeto foi combinada com alguém, porque o formulário já a traz preenchida.

Procure, nesta ordem: pessoa com mais horas do que cabem até a data; requisito sem tarefa; fatia que usa o código da fatia de outra pessoa e não espera por ela;
tarefa sem ninguém; a fatia mais arriscada no fim; cadastro antes do outro que ele escolhe numa lista, como *Carro* antes de *Cliente*; data final depois do
prazo. Traga até cinco pontos. Requisito com `postponed` foi cortado de propósito: não é falta. Se uma regra ou um requisito não funcional dependia dele, avise.
E veja o mapa de contexto: a ligação que só servia ao requisito cortado sai dele, na atividade 05.

Não peça predecessora por causa de um cadastro ou do passo anterior do processo: um orçamento aprovado, num registro de teste, basta para escrever o pagamento.
E se as horas cabem e o término passa da data, a causa é a espera: veja primeiro os documentos com uma pessoa só e as predecessoras que sobram.

## Pronta quando

Todo requisito tem uma tarefa ou *Fica para depois*, toda tarefa tem uma pessoa, as horas de cada um cabem até a data combinada, e a primeira fatia é uma que o
cliente reconhece como o coração do sistema.
