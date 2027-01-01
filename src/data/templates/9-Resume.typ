// A modern one-page resume. Replace the details with your own.
#let accent = rgb("#4f46e5")
#set page(paper: "a4", margin: (x: 1.8cm, y: 1.6cm))
#set text(font: "New Computer Modern", size: 10.5pt)
#set par(justify: true)
#show heading.where(level: 2): it => block(above: 1.2em, below: 0.6em)[
  #text(fill: accent, weight: "bold", upper(it.body))
  #v(-0.7em)
  #line(length: 100%, stroke: 0.6pt + accent)
]
#let entry(title, place, dates, body) = block(below: 0.9em)[
  *#title* #h(1fr) #text(fill: gray)[#dates] \
  #emph(place) \
  #body
]

#align(center)[
  #text(size: 24pt, weight: "bold")[Alex Morgan] \
  #v(2pt)
  Product Designer · alex\@example.com · +1 555 0100 · example.com
]

== Profile
Designer with six years of experience turning complex problems into simple, friendly products. I enjoy working closely with engineers and testing ideas with real people early.

== Experience
#entry([Senior Product Designer], [Brightline Apps], [2022 – now])[
  - Led the redesign of the mobile app; weekly active users grew by 30%.
  - Built a design system used by four product teams.
]
#entry([Product Designer], [Northwind Studio], [2019 – 2022])[
  - Designed onboarding and checkout flows for clients in retail and travel.
]

== Education
#entry([BA in Interaction Design], [City University], [2015 – 2019])[]

== Skills
#grid(columns: (1fr, 1fr, 1fr), gutter: 6pt,
  [User research], [Prototyping], [Design systems],
  [Figma], [HTML & CSS], [Workshops],
)
