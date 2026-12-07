# Regras de tradução (obrigatórias) - pt-BR

Cada capítulo traduzido é copiado de `docs/` para `docs-pt/`, mantendo o
caminho relativo. Estas regras são validadas pelo build (`make check-pt`).

1. **Frontmatter**: mantenha exatamente o mesmo `id` (por exemplo `[1.1.0]`) e a
   mesma forma YAML; traduza apenas o valor de `title`.
2. **Blocos de código**: cada bloco cercado (go, sh, yaml, mermaid, http...)
   fica byte a byte idêntico ao original. Nunca traduza código nem os
   comentários dentro do código.
3. **Componentes MDX** (`<DeepDive title="...">`, `<Warning title="...">`,
   `<Axiom>`): traduza o texto e os atributos `title`, e mantenha o conteúdo de
   cada componente em **uma única linha física**, com a tag de fechamento
   nessa mesma linha.
4. **Cabeçalhos**: profundidade máxima h3, com a mesma estrutura do original.
5. **Sem emoji.**
6. **Links markdown**: mantenha as URLs; traduza apenas o texto visível.
7. **Não adicione, remova nem reordene** seções, parágrafos, tabelas ou itens de
   lista. Traduza as tabelas célula por célula, mantendo a estrutura.
8. **Termos técnicos**: mantenha em inglês os que os desenvolvedores usam assim:
   goroutine, channel, socket, deadline, payload, handshake, buffer,
   middleware, framework, timeout, header. Para o resto use português
   consagrado ("troca de chaves", "pós-quântico").
9. **Arquivo completo**: nada de resumos, omissões ou "...".

Use português brasileiro (pt-BR), tratamento informal "você", mantendo o tom
caloroso e conversacional do livro original.
