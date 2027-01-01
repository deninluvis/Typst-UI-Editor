// A certificate, landscape, with a double border.
#set page(paper: "a4", flipped: true, margin: 1.5cm)
#set text(font: "Libertinus Serif")
#let gold = rgb("#b45309")

#rect(width: 100%, height: 100%, stroke: 3pt + gold, inset: 6pt)[
  #rect(width: 100%, height: 100%, stroke: 0.8pt + gold, inset: 1.5cm)[
    #set align(center)
    #v(0.6cm)
    #text(size: 14pt, tracking: 3pt, fill: gold)[CERTIFICATE OF ACHIEVEMENT]
    #v(0.8cm)
    #text(size: 12pt)[This certificate is proudly presented to]
    #v(0.3cm)
    #text(size: 36pt, style: "italic")[Jordan Rivera]
    #v(0.2cm)
    #line(length: 50%, stroke: 0.6pt + gold)
    #v(0.3cm)
    #text(size: 12pt)[for outstanding work in the *Spring Science Fair*]
    #v(1fr)
    #grid(columns: (1fr, 1fr), gutter: 2cm,
      [#line(length: 70%) Date: #datetime.today().display()],
      [#line(length: 70%) Signature],
    )
  ]
]
