# Reglas de traducción (obligatorias)

Cada capítulo traducido se copia de `docs/` a `docs-es/` manteniendo la ruta
relativa. Estas reglas las valida el build (`make check-es`), así que un
capítulo que no las cumpla está incompleto:

1. **Frontmatter**: conserva exactamente el mismo `id` (por ejemplo `[1.1.0]`)
   y la misma forma YAML; traduce solo el valor de `title`.
2. **Bloques de código**: cada bloque cercado (go, sh, yaml, mermaid, http...)
   queda byte por byte idéntico al original. Nunca traduzcas código ni los
   comentarios dentro del código.
3. **Componentes MDX** (`<DeepDive title="...">`, `<Warning title="...">`,
   `<Axiom>`): traduce su texto y sus atributos `title`, y mantén el contenido
   de cada componente en **una sola línea física**, con su etiqueta de cierre
   en esa misma línea.
4. **Encabezados**: profundidad máxima h3, con la misma estructura que el
   original.
5. **Sin emoji.**
6. **Enlaces markdown**: conserva las URLs; traduce solo el texto visible.
7. **No agregues, quites ni reordenes** secciones, párrafos, tablas ni ítems de
   lista. Traduce las tablas celda por celda, conservando la estructura.
8. **Términos técnicos**: mantén en inglés los que los desarrolladores usan
   así: goroutine, channel, socket, deadline, payload, handshake, buffer,
   middleware, framework, timeout, header. Para el resto usa español
   asentado ("intercambio de claves", "post-cuántico").
9. **Archivo completo**: nada de resúmenes, omisiones ni "...".

Español neutro, tuteo informal, el mismo tono cálido y conversacional del libro
original.
