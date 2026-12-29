# Requisitos: Acervo (exemplo do esqueleto)

<!-- Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json.
     Não edite: mude no VargasCode CASE, salve o Backup JSON por cima do anterior e rode o comando de novo. -->

## 1. Visão geral

Guardar as obras da biblioteca, para que qualquer pessoa da universidade as consulte.

**Cliente**: Biblioteca universitária

**Quem usa**: O administrador cataloga as obras. O usuário as consulta.

## 2. Requisitos funcionais

### Acervo

As obras que a biblioteca tem.

#### Obra

O livro como título: o que ele é, e não o volume na estante. Contexto: Acervo.

| Requisito | Ator | Para quê | Regras | Não funcionais |
|---|---|---|---|---|
| `RF01` Catalogar obra | Administrador | Registrar uma obra no acervo, com título, autores, assunto e, se houver, o ISBN. | RN-01, RN-02 | RNF01 |
| `RF02` Consultar obra | Usuário | Ver os dados de uma obra do acervo. | — | — |

**Campos de Obra**

| Campo | Tipo | Uso | Observação |
|---|---|---|---|
| Título | texto | obrigatório | Até 200 caracteres. |
| Autores | texto longo | obrigatório | Um por linha, de 1 a 20. |
| Assunto | texto | obrigatório | Até 120 caracteres. |
| ISBN | texto | opcional | Com ou sem hífens. |

## 3. Regras de negócio

| Regra | O que diz | Tipo | Requisitos |
|---|---|---|---|
| `RN-01` | O ISBN é opcional; quando informado, tem 10 ou 13 dígitos e o dígito verificador certo. | restrição | RF01 |
| `RN-02` | Não há duas obras com o mesmo ISBN. | restrição | RF01 |

## 4. Requisitos não funcionais

| Requisito | O que garante | Como se confere | Vale para |
|---|---|---|---|
| `RNF01` Registro das mudanças (segurança) | Toda mudança no acervo e toda tentativa negada ficam registradas, com quem fez, quando e o quê. | O teste de cada fatia que muda o acervo confere o registro. | RF01 |
| `RNF02` Entrada no sistema (segurança) | Só quem entrou no sistema consulta ou muda alguma coisa nele. | Um teste chama cada operação sem ter entrado e confere a recusa. | o sistema todo |
