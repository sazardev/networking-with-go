# Networking with Go - La Guía Fácil

[English edition](README.md) | **Español**

**Networking with Go** es un libro libre y práctico que enseña redes de computadoras y programación de redes en Go de principio a fin: cómo funcionan realmente las redes, cómo escribir código de red real en Go y cómo usar ese código para construir APIs de producción y hacer trabajo de seguridad ofensiva y defensiva.

## Edición en español

La edición inglesa es la fuente canónica y vive en `docs/`. La edición en español vive en [`docs-es/`](docs-es/README.md) y se está traduciendo por fases, capítulo por capítulo.

Estado actual (fase 2):

- **[Parte 1 completa (22 capítulos): Fundamentos de redes](https://networking.sazardev.stream/read/es/networking-foundations/index.html)**
- [Go para redes en 2026: la biblioteca estándar moderna](docs-es/advanced/23-go-networking-in-2026.mdx)
- [Una última palabra](docs-es/back-matter/01-a-final-word.mdx)
- Edición web multilingüe en [`/read/es/`](website/read/es/index.html), con selector EN/ES/PT/IT/DE/FR/JA/ZH/KO/RU/HI/TR/NL/PL en el lector

Faltan por traducir: el resto de las ediciones alemana, francesa, japonesa, china, coreana, rusa, hindi, turca, neerlandesa y polaca; el español y el portugués están completos.

Las contribuciones de traducción son bienvenidas. Consulta las reglas en [`docs-es/README.md`](docs-es/README.md).

## Cómo construir la edición en español

La edición española tiene su propia configuración (`go-pretty-pdf-es.yml`) para no mezclar idiomas en el PDF inglés:

```sh
make check-es   # valida frontmatter, IDs y profundidad de encabezados
make pdf-es     # genera networking-with-go-es.pdf
make epub-es    # genera networking-with-go-es.epub
```

Requiere [go-pretty-pdf](https://github.com/sazardev/go-pretty-pdf):

```sh
go install github.com/sazardev/go-pretty-pdf/cmd/pretty-pdf@v0.8.0
```

## Qué contiene el libro completo

El libro inglés cubre, en orden: fundamentos de redes (Parte 1), Go desde cero, redes en Go con teoría y práctica (Parte 2), temas avanzados y especializados, ciberseguridad y hacking ético (Parte 3), y APIs de producción con arquitecturas limpias. El índice completo está en el [README en inglés](README.md).

## Licencia

- **Código** (`exercises/`, `website/`, herramientas): [MIT](LICENSE).
- **Texto del libro** (`docs/**/*.mdx`, `docs-es/**/*.mdx` y cualquier PDF/EPUB/HTML generado): [CC BY-NC 4.0](LICENSE-CONTENT), con atribución a Omar Flores Salazar.
