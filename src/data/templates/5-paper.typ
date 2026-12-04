#set page(paper: "a4", margin: 2cm, numbering: "1")
#set text(size: 10pt)
#set par(justify: true)
#set heading(numbering: "1.")
#set math.equation(numbering: "(1)")

#align(center)[
  #text(16pt, weight: "bold")[Paper Title]
  \ Author One, Author Two
  \ _University_
]

#block(inset: (x: 2em))[*Abstract.* A short summary of the paper.]

#show: columns.with(2)

= Introduction
Background and motivation.

= Method
The main equation:
$ E = m c^2 $ <eq>
As shown in @eq, energy and mass are related.

= Conclusion
What we found.
