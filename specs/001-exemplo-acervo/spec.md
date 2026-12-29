# Especificação: Acervo

<!-- Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json.
     Não edite: mude o caso de uso no VargasCode CASE, salve o Backup JSON por cima do anterior e rode o comando de novo.
     Só a linha Situação muda aqui: Especificada enquanto falta código; Implementada quando todo critério tem teste. -->

**Módulo**: `packages/modules/acervo`

## Casos de uso

### UC01 · Catalogar obra

**Situação**: Implementada  
**Ator**: Administrador  
**Requisitos**: RF01

**Resumo**: O administrador registra uma obra no acervo, para que ela possa ser consultada.

**Pré-condições**

- O administrador entrou no sistema.

**Pós-condições**

- A obra está no acervo, e a auditoria diz quem a catalogou.

**Fluxo principal**

1. O administrador informa o título, os autores, o assunto e, se houver, o ISBN.
2. O sistema confere os dados (RN-01).
3. O sistema confere se o ISBN já está no acervo (RN-02).
4. O sistema grava a obra, registra a catalogação na auditoria e mostra os dados dela.

**Fluxos alternativos**

- **1a. Quem tenta não é administrador**
  - 1a.1. O sistema recusa e registra a tentativa na auditoria.
- **2a. Dado fora das regras**
  - 2a.1. O sistema recusa e aponta o campo errado (RN-01).
  - 2a.2. O administrador corrige, e o fluxo volta ao passo 2.
- **3a. ISBN já cadastrado**
  - 3a.1. O sistema recusa e avisa que a obra já está no acervo (RN-02).

**Critérios de aceite**

- **[1.1]** **Dado** um administrador com os dados de uma obra e o ISBN " 978-0-321-12521-7 ", com hífens e com espaços nas pontas, **quando** ele cataloga a obra, **então** ela fica no acervo com o ISBN 9780321125217 e os textos sem espaços nas pontas, e a auditoria diz quem a catalogou (fluxo principal).
- **[1.2]** **Dado** um ISBN com o dígito verificador errado ou que não tenha 10 nem 13 dígitos, um título com 201 caracteres ou uma lista de autores vazia, **quando** o administrador tenta catalogar a obra, **então** o sistema recusa, aponta o campo errado e não grava nada (`RN-01`; fluxo 2a).
- **[1.3]** **Dada** uma obra que já está no acervo com um ISBN, **quando** o administrador cataloga outra com o mesmo ISBN, com ou sem hífens, **então** o sistema recusa e avisa que o ISBN já está cadastrado; duas obras sem ISBN são aceitas (`RN-02`; fluxo 3a).
- **[1.4]** **Dada** uma pessoa que entrou com o papel Usuário, **quando** ela tenta catalogar uma obra, **então** o sistema recusa, e a tentativa fica na auditoria (fluxo 1a).

### UC02 · Consultar obra

**Situação**: Implementada  
**Ator**: Usuário (secundário: Administrador)  
**Requisitos**: RF02

**Resumo**: Quem entrou no sistema vê os dados de uma obra do acervo.

**Pré-condições**

- A pessoa entrou no sistema.

**Pós-condições**

- Nada muda no acervo.

**Fluxo principal**

1. A pessoa informa o identificador da obra.
2. O sistema mostra o título, os autores, o assunto e o ISBN.

**Fluxos alternativos**

- **2a. A obra não existe**
  - 2a.1. O sistema avisa que não encontrou a obra.

**Critérios de aceite**

- **[2.1]** **Dada** uma obra que está no acervo, **quando** uma pessoa que entrou no sistema a consulta, **então** ela vê o título, os autores, o assunto e o ISBN, e a consulta não vai para a auditoria (fluxo principal).
- **[2.2]** **Dado** um identificador que não é de nenhuma obra, **quando** a pessoa consulta, **então** o sistema avisa que não encontrou a obra (fluxo 2a).

## Regras de negócio

- `RN-01` (restrição): O ISBN é opcional; quando informado, tem 10 ou 13 dígitos e o dígito verificador certo.
- `RN-02` (restrição): Não há duas obras com o mesmo ISBN.

## Requisitos não funcionais

- `RNF01` (segurança; pesa no UC01): Toda mudança no acervo e toda tentativa negada ficam registradas, com quem fez, quando e o quê. Como se confere: O teste de cada fatia que muda o acervo confere o registro.
- `RNF02` (segurança; vale para o sistema todo): Só quem entrou no sistema consulta ou muda alguma coisa nele. Como se confere: Um teste chama cada operação sem ter entrado e confere a recusa.
