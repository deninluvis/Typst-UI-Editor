// Slides: every level-1 heading starts a new 16:9 slide.
#set page(width: 25.4cm, height: 14.29cm, margin: (x: 2cm, y: 1.5cm), numbering: "1", number-align: right)
#set text(size: 22pt)
#show heading.where(level: 1): it => {
  pagebreak(weak: true)
  text(size: 30pt, fill: rgb("#4f46e5"), it.body)
  v(0.6em)
}

#align(center + horizon)[
  #text(size: 40pt, weight: "bold")[Presentation title]

  #text(size: 20pt)[Your Name · #datetime.today().display("[month repr:long] [year]")]
]

= Agenda
+ The problem
+ Our idea
+ Next steps

= The problem
- One clear point per line
- Keep it short
- Use pictures where you can

= Our idea
#grid(
  columns: (1fr, 1fr),
  gutter: 1cm,
  [Text on the left side of the slide.],
  rect(width: 100%, height: 5cm, fill: luma(235), radius: 6pt)[#align(center + horizon)[Image here]],
)

= Next steps
$ "growth" = "ideas" times "work" $

#align(center)[*Thank you!*]
