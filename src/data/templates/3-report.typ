#set page(paper: "a4", margin: 2.5cm, numbering: "1")
#set text(size: 11pt)
#set heading(numbering: "1.1")
#set par(justify: true)

#align(center)[
  #text(20pt, weight: "bold")[Report Title]
  #v(4pt)
  Author Name · #datetime.today().display()
]

#outline()

= Introduction
What this report is about.

= Results
#figure(
  table(columns: 3,
    [*Item*], [*Value*], [*Change*],
    [A], [12], [+3%],
    [B], [7], [−1%],
  ),
  caption: [Key results],
)

= Conclusion
The main findings.
