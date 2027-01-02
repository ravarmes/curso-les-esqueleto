# Modelo de domínio: Acervo (exemplo do esqueleto)

<!-- Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json.
     Não edite: mude no VargasCode IACASE e rode o comando de novo. -->

## 1. Subdomínios

| Subdomínio | Responsabilidade | Classificação | Justificativa |
|---|---|---|---|
| Acervo | Guardar o que a biblioteca tem e deixar que as pessoas consultem. | de suporte | É cadastro e consulta, sem regra que diferencie esta biblioteca de outra. |

## 2. Contextos delimitados

| Contexto | Subdomínio | Possui | Não possui | Regras (RN) |
|---|---|---|---|---|
| Acervo | Acervo | As obras, com título, autores, assunto e ISBN. | Os volumes na estante e os empréstimos, que este exemplo não tem. | RN-01, RN-02 |

## 3. Mapa de contexto

```mermaid
flowchart LR
  Acervo["Acervo"]
```

## 4. Linguagem ubíqua

| Termo | Contexto | Significado | Nome no código | Não use |
|---|---|---|---|---|
| Obra | Acervo | O livro como título: o que ele é, e não o volume na estante. | `Obra` | livro, volume |
| Catalogar | Acervo | Registrar no acervo um título que ainda não está nele. No sistema, é inserir uma obra. | `inserirObra` | — |
| ISBN | Acervo | O número que identifica a edição de um livro, com 10 ou 13 dígitos. | `Isbn` | — |

## 5. Estados

Nenhuma entidade tem estados no modelo. Se alguma muda de situação, os estados dela entram pelo VargasCode IACASE (atividade 05).
