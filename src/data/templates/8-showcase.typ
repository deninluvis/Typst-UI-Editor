// A tour of what this editor and Typst can do. Change anything and watch the preview.
#set page(paper: "a4", margin: 2cm, numbering: "1 / 1", header: context {
  if counter(page).get().first() > 1 [_Typst Editor showcase_ #h(1fr) #datetime.today().display()]
})
#set text(size: 11pt)
#set par(justify: true)
#set heading(numbering: "1.")
#set math.equation(numbering: "(1)")

#align(center)[
  #text(size: 26pt, weight: "bold", fill: gradient.linear(rgb("#4f46e5"), rgb("#db2777")))[Showcase]

  #text(size: 13pt)[Everything on these pages was made with the buttons and palettes of the editor.]
]

#outline(indent: auto)

= Text
Text can be *bold*, _italic_, #underline[underlined], #strike[struck out], #overline[overlined], #highlight[highlighted], #smallcaps[Small Caps], #upper[upper case], H#sub[2]O and E = mc#super[2]. It can be #text(fill: rgb("#dc2626"))[red], #text(size: 14pt)[bigger] or in #text(font: "DejaVu Sans Mono")[a monospace font], and inline `code` too.#footnote[Footnotes are numbered and collected at the bottom of the page.]

This paragraph is justified, so both edges are straight, because the document starts with `#set par(justify: true)`. Typst hyphenates and spaces the words so the lines fill the whole width neatly, just like in a printed book.

#quote(block: true, attribution: [Typst documentation])[Typst is a new markup-based typesetting system that is designed to be as powerful as LaTeX while being much easier to learn and use.]

== Lists
- A bullet list
  - with a nested item
+ A numbered list
+ that counts by itself
/ Term: and a term list with its description

= Math
Inline math like $a^2 + b^2 = c^2$ sits in the text. Block math is centred and numbered:
$ sum_(k=1)^n k = (n(n+1)) / 2 $ <sum>
$ integral_0^infinity e^(-x^2) dif x = sqrt(pi) / 2 $
$ A = mat(1, 2; 3, 4), quad f(x) = cases(x^2 &"if" x >= 0, -x &"otherwise") $
@sum is referenced by its label, and the number updates by itself.

= Tables and figures
#figure(
  table(
    columns: 3,
    fill: (x, y) => if y == 0 { rgb("#eef2ff") },
    table.header([*Feature*], [*Where*], [*Shortcut*]),
    [Bold], [Toolbar], [Ctrl + B],
    [Math palette], [π button], [—],
    [Find and replace], [Magnifier button], [Ctrl + F],
  ),
  caption: [A table made with the table builder.],
) <features>

@features has a header row, a caption and a label, so it can be referenced like this.

#figure(
  ```python
  def greet(name):
      return f"Hello, {name}!"
  ```,
  caption: [A code block with syntax highlighting.],
)

= Drawing and layout
#grid(
  columns: 4,
  gutter: 12pt,
  rect(width: 100%, height: 50pt, fill: rgb("#c7d2fe"), radius: 6pt),
  circle(radius: 25pt, fill: gradient.radial(rgb("#fde68a"), rgb("#f59e0b"))),
  polygon.regular(vertices: 6, size: 55pt, fill: rgb("#bbf7d0")),
  rotate(10deg, reflow: true, rect(width: 90pt, height: 40pt, stroke: (paint: rgb("#db2777"), thickness: 2pt, dash: "dashed"))),
)

#columns(2)[
  Text can flow in two columns. This is useful for newsletters and papers. The columns balance themselves on the page.

  #colbreak()
  A `#colbreak()` moves the rest of the text into the next column, whatever the length.
]

= Scripting
#let fruits = ("apple", "banana", "cherry")
#let shout(word) = upper(word) + "!"

Variables and loops: #for (i, f) in fruits.enumerate() [#(i + 1). #f #h(8pt)]

A function of your own: #shout("hello"). A calculation: $2^10 = #calc.pow(2, 10)$.

This document has #context counter(heading).final().first() main sections and #context counter(page).final().first() pages.
