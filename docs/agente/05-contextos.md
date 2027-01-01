# 05 · Definir os contextos delimitados

**De quem é:** da pessoa, no IACASE, em *Modelo de Domínio*. **Leia:** `docs/requisitos/requisitos.md` e `docs/dominio.md`.

## Elaborar

É dela, nos quatro passos da tela. Diga o que se decide em cada um, com um exemplo do sistema dela:

1. **Agrupar:** os conceitos que mudam juntos, em volta de cada processo. O botão *Montar os grupos* faz a sugestão;
2. **Comparar** os grupos que se tocam pelas quatro pistas: as palavras, as pessoas, as regras e os registros são os mesmos dos dois lados?;
3. **Nomear** cada contexto com uma palavra do negócio e escrever o que ele possui e o que não possui;
4. **Ligar:** quem fornece, quem usa, o que passa e se é *pergunta* (quem usa vai buscar) ou *aviso* (quem fornece conta o que aconteceu).

Depois vem a *Linguagem Ubíqua*, com o nome que cada termo tem no código: substantivo para o que é, `Emprestimo`; verbo para o que se faz, `incluirDevolucao`. Quem usa o
sistema fala outra palavra? Ela é o termo, e a definição aponta para o nome do requisito: "**Devolver**: trazer o exemplar de volta. No sistema, é incluir uma
devolução". Por fim, os *Estados* de quem muda de situação. Termine com: **Confira a atividade 05**.

## Conferir

Procure, nesta ordem: regra que precisa dos dados dos dois lados de uma fronteira; ligação que falta; dois contextos que **perguntam** um ao outro; contexto que é só um
cadastro sem regra e podia ser parte de outro; palavra com dois sentidos no mesmo contexto; estado do qual não se sai e que não é o fim; termo da coluna *Não
usar* que aparece numa regra. Traga até cinco pontos. Na fronteira, diga o que se ganha e o que se perde dos dois jeitos, e deixe a escolha com ela.

**Duas setas entre os mesmos contextos são normais** quando uma é pergunta e a outra é aviso, ou quando as duas perguntas partem do mesmo lado. O que não pode são
os dois perguntarem um ao outro: cada módulo precisaria do outro para existir. As saídas, na ordem em que se tenta: trocar uma das perguntas por um aviso; levar o
conceito para o lado que o muda no dia a dia (na biblioteca, o exemplar é da Circulação, porque é o empréstimo que muda a situação dele); juntar os dois.

O login e o registro de quem mudou o quê já vêm prontos no repositório: não proponha contexto para eles.

## Pronta quando

Todo conceito está em um contexto, cada ligação entre contextos diz o que passa, e o glossário tem o nome no código de cada termo.
