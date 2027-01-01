// A school or university assignment with a title block, numbered questions and references.
#set page(paper: "a4", margin: 2.5cm, numbering: "1")
#set text(size: 11pt)
#set par(justify: true)
#set heading(numbering: "1.")

#grid(columns: (1fr, auto),
  [*Student:* Sam Lee \ *Class:* Physics 101],
  align(right)[*Teacher:* Dr. Patel \ *Due:* #datetime.today().display("[day] [month repr:long] [year]")],
)
#line(length: 100%)
#align(center, text(size: 18pt, weight: "bold")[Assignment 3: Motion and Forces])
#v(6pt)

= Question
A car accelerates from rest at $2 "m/s"^2$ for $5$ seconds. How far does it travel?

*Answer.* Using $s = 1/2 a t^2$:
$ s = 1/2 dot 2 dot 5^2 = 25 "m" $

= Question
Explain Newton's third law with an everyday example.

*Answer.* For every action there is an equal and opposite reaction. When you push against a wall, the wall pushes back on you with the same force, which is why you can push yourself away from it.

= Reflection
Write a few sentences about what you found hardest in this assignment.
