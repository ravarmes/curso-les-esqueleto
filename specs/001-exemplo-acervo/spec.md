# Especificação: Acervo (exemplo)

**Pasta**: `specs/001-exemplo-acervo/`
**Data**: 2026-12-26
**Módulo**: `acervo` (`packages/modules/acervo`) · schema `acervo` (role `mod_acervo`)

> Este é o exemplo do esqueleto, tirado do sistema da biblioteca. Leia, use como modelo e apague com
> `npm run remover:exemplo` quando a sua primeira fatia estiver verde.

## Histórias e critérios de aceite

### História 1 · Catalogar uma obra

**Situação**: Implementada
**Ator**: Administrador (`administrador`)

**Fluxo principal**

1. O administrador informa título, autores (ao menos um), assunto e, se houver, o ISBN.
2. O sistema tira os espaços das pontas, tira os hífens do ISBN e confere o dígito verificador.
3. O sistema grava a obra, registra `obra.catalogada` na auditoria, na mesma transação, e devolve a obra com o endereço dela.

**Fluxos alternativos**

- **1a.** Quem pede não é administrador: o sistema recusa e registra a tentativa.
- **2a.** Título, autores, assunto ou ISBN fora das regras: o sistema recusa e aponta o campo.
- **3a.** Já existe uma obra com o mesmo ISBN: o sistema recusa.

**Critérios de aceite**

- **[1.1]** **Dado** um administrador, **quando** envia `POST /api/v1/acervo/obras` com título, autores, assunto e o ISBN
  `" 978-0-321-12521-7 "`, **então** recebe `201` com o header `Location`, os textos sem espaços nas pontas e o ISBN
  `"9780321125217"`, e a auditoria ganha o evento `obra.catalogada`.
- **[1.2]** **Dado** um ISBN com dígito verificador errado ou que não tenha 10 nem 13 dígitos, um título com mais de 200
  caracteres ou uma lista de autores vazia, **quando** tenta catalogar, **então** recebe `400 /problems/validation-error`
  com o nome do campo, e nada é gravado (`RN-01`).
- **[1.3]** **Dado** uma obra já catalogada com um ISBN, **quando** outra é enviada com o mesmo ISBN, com ou sem hífens,
  **então** recebe `409 /problems/isbn-ja-cadastrado`; duas obras sem ISBN são aceitas (`RN-02`).
- **[1.4]** **Dado** alguém com o papel `usuario`, **quando** tenta catalogar, **então** recebe `403 /problems/forbidden` e
  a tentativa fica na auditoria como `authz.denied`.

### História 2 · Consultar uma obra

**Situação**: Implementada
**Ator**: qualquer pessoa logada

**Fluxo principal**

1. A pessoa pede uma obra pelo identificador.
2. O sistema devolve os dados dela.

**Fluxos alternativos**

- **2a.** A obra não existe: o sistema avisa.

**Critérios de aceite**

- **[2.1]** **Dado** uma obra catalogada, **quando** qualquer pessoa logada chama `GET /api/v1/acervo/obras/{obraId}`,
  **então** recebe `200` com os dados dela, e a consulta não gera evento de auditoria.
- **[2.2]** **Dado** um identificador que não é de nenhuma obra, **quando** consulta, **então** recebe
  `404 /problems/not-found`; se não estiver no formato UUID, `400 /problems/validation-error`.
- **[2.3]** (tela) **Dado** a tela do Acervo, **quando** o administrador cataloga uma obra, **então** vê os dados dela e a
  encontra pelo identificador; cada recusa da API aparece ao lado do campo ou no alto do formulário.

## Regras de negócio

- `RN-01`: o ISBN é opcional; quando informado, tem 10 ou 13 dígitos e o dígito verificador certo.
- `RN-02`: não há duas obras com o mesmo ISBN.

## Casos de borda

- ISBN-10 terminado em `x`: aceito, e guardado com `X` maiúsculo (`[1.1]`).
- Título com 200 caracteres: aceito; com 201: recusado. Lista com 20 autores: aceita; com 21: recusada (`[1.2]`).
- Dois cadastros do mesmo ISBN ao mesmo tempo: um é gravado, o outro recebe `409` (`[1.3]`).

## Contrato

- `contracts/openapi/paths/acervo.yaml`: operações `catalogarObra` e `consultarObra`.
- `contracts/db/migrations/0002_acervo.sql`: tabela `acervo.obras`.

## Fora do escopo

- Editar, buscar e apagar obras; cadastrar exemplares.
