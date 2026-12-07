# Print and web builds for the book.
#
# `pretty-pdf` alone cannot render the book's Mermaid diagrams (v0.8.0 prints
# them as literal text and blocks both network and file:// subresources), so
# `pdf` and `epub` first materialize build/docs with the checked-in SVGs from
# assets/diagrams inlined. `make diagrams` is the authoring step that produces
# those SVGs; it needs Node.js and is never used by CI.
PRETTY_PDF ?= pretty-pdf

.PHONY: pdf epub pdf-es epub-es check-es diagrams clean

pdf:
	go run tools/diagrams/main.go
	$(PRETTY_PDF) build --source build/docs --out networking-with-go.pdf

epub:
	go run tools/diagrams/main.go
	$(PRETTY_PDF) epub --source build/docs --out networking-with-go.epub

# Spanish edition (docs-es/). It has no Mermaid diagrams of its own yet, so
# these targets call pretty-pdf directly; add a diagrams step only if a
# translated chapter introduces a Mermaid block.
pdf-es:
	$(PRETTY_PDF) build --config go-pretty-pdf-es.yml --out networking-with-go-es.pdf

epub-es:
	$(PRETTY_PDF) epub --config go-pretty-pdf-es.yml --out networking-with-go-es.epub

check-es:
	$(PRETTY_PDF) check --config go-pretty-pdf-es.yml

# Portuguese (Brazil) and Italian editions follow the same shape as the
# Spanish one: their own docs tree and their own config.
pdf-pt:
	$(PRETTY_PDF) build --config go-pretty-pdf-pt.yml --out networking-with-go-pt.pdf

epub-pt:
	$(PRETTY_PDF) epub --config go-pretty-pdf-pt.yml --out networking-with-go-pt.epub

check-pt:
	$(PRETTY_PDF) check --config go-pretty-pdf-pt.yml

pdf-it:
	$(PRETTY_PDF) build --config go-pretty-pdf-it.yml --out networking-with-go-it.pdf

epub-it:
	$(PRETTY_PDF) epub --config go-pretty-pdf-it.yml --out networking-with-go-it.epub

check-it:
	$(PRETTY_PDF) check --config go-pretty-pdf-it.yml

# Any other edition by language code: make check-de, pdf-fr, epub-ja ...
check-%:
	$(PRETTY_PDF) check --config go-pretty-pdf-$*.yml

pdf-%:
	$(PRETTY_PDF) build --config go-pretty-pdf-$*.yml --out networking-with-go-$*.pdf

epub-%:
	$(PRETTY_PDF) epub --config go-pretty-pdf-$*.yml --out networking-with-go-$*.epub

diagrams:
	go run tools/diagrams/main.go -render

clean:
	rm -rf build networking-with-go.pdf networking-with-go.epub
