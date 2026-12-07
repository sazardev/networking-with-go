# Regole di traduzione (obbligatorie) - italiano

Ogni capitolo tradotto viene copiato da `docs/` a `docs-it/`, mantenendo il
percorso relativo. Queste regole sono validate dal build (`make check-it`).

1. **Frontmatter**: mantieni esattamente lo stesso `id` (per esempio
   `[1.1.0]`) e la stessa forma YAML; traduci solo il valore di `title`.
2. **Blocchi di codice**: ogni blocco delimitato (go, sh, yaml, mermaid,
   http...) resta identico byte per byte all'originale. Non tradurre mai il
   codice né i commenti dentro il codice.
3. **Componenti MDX** (`<DeepDive title="...">`, `<Warning title="...">`,
   `<Axiom>`): traduci il testo e gli attributi `title`, e mantieni il
   contenuto di ogni componente su **una sola riga fisica**, con il tag di
   chiusura sulla stessa riga.
4. **Intestazioni**: profondità massima h3, con la stessa struttura
   dell'originale.
5. **Nessuna emoji.**
6. **Link markdown**: mantieni gli URL; traduci solo il testo visibile.
7. **Non aggiungere, rimuovere o riordinare** sezioni, paragrafi, tabelle o
   elementi di elenco. Traduci le tabelle cella per cella, mantenendo la
   struttura.
8. **Termini tecnici**: lascia in inglese quelli che gli sviluppatori usano
   così: goroutine, channel, socket, deadline, payload, handshake, buffer,
   middleware, framework, timeout, header. Per il resto usa l'italiano
   consolidato ("scambio di chiavi", "post-quantistico").
9. **File completo**: niente riassunti, omissioni o "...".

Usa un italiano standard, con il "tu" informale, mantenendo il tono caldo e
conversazionale del libro originale.
