# Edición en español

Este directorio contiene la traducción al español de **Networking with Go, Made
Easy**, capítulo por capítulo. La edición inglesa vive en `docs/` y sigue siendo
la fuente canónica; esta es una edición paralela, no un reemplazo.

## Estado

Traducción **completa**: los 162 capítulos están en español y la edición web
bilingüe vive en `/read/es/`, con selector EN/ES en el lector.

- `make check-es` valida los 162 archivos sin errores.
- Cada traducción conserva el `id` del capítulo original, sus bloques de código
  intactos y su estructura de secciones.
- `TRANSLATION-RULES.md` documenta las reglas que sigue cada traductor (humano
  o agente).

Las correcciones y mejoras de la edición española se hacen en tandas,
manteniendo la misma estructura de carpetas y los mismos IDs que la edición
inglesa.

## Cómo se construye

El build español usa su propia configuración para no mezclar idiomas en el PDF
inglés:

```sh
make check-es   # valida frontmatter, IDs y profundidad de encabezados
make pdf-es     # genera networking-with-go-es.pdf
make epub-es    # genera networking-with-go-es.epub
```

## Reglas de traducción

- **El código no se traduce.** Los bloques de código, nombres de paquetes,
  identificadores y comandos quedan idénticos a la edición inglesa: así los
  ejemplos siguen compilando y coinciden con los del libro original.
- **Términos técnicos establecidos se conservan**: goroutine, channel, socket,
  deadline, payload, handshake, buffer, middleware, framework. Cuando hay una
  traducción asentada, se usa: "intercambio de claves", "suite de cifrado",
  "post-cuántico", "carga útil".
- **Los componentes MDX van en una sola línea física**: `<DeepDive>`,
  `<Warning>` y `<Axiom>` se escriben completos en una línea, por largos que
  parezcan.
- **Máximo h3** para encabezados, y líneas de código de menos de 85 caracteres
  (contando tabulaciones como 8 espacios).
- **Los IDs de frontmatter se mantienen iguales** a los de la edición inglesa
  (`[X.Y.Z]`), porque identifican el mismo capítulo en ambas ediciones.
- **Español neutro con "tú"**, el mismo tono directo y conversacional del
  original.
