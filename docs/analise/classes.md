# Classes: Acervo (exemplo do esqueleto)

<!-- Gerado pelo comando npm run specs, a partir de docs/case/exemplo-acervo.json.
     Não edite: mude no VargasCode CASE, salve o Backup JSON por cima do anterior e rode o comando de novo. -->

## Acervo

| Classe | Categoria | Agregado |
|---|---|---|
| `Obra` | aggregate root | `Obra` |
| `TituloDaObra` | value object | `Obra` |
| `Isbn` | value object | `Obra` |

```mermaid
classDiagram
  direction LR
  class Obra {
    <<aggregate root>>
    +id: String
    +titulo: TituloDaObra
    +autores: String[]
    +assunto: String
    +isbn: Isbn
    +criadoEm: String
    +catalogar(input: CatalogarObraInput) Obra
  }
  class TituloDaObra {
    <<value object>>
    +valor: String
    +de(bruto: String) TituloDaObra
  }
  class Isbn {
    <<value object>>
    +valor: String
    +de(bruto: String) Isbn
    +ehIgualA(outro: Isbn) boolean
  }
```
