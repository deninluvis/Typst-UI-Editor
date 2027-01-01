// A recipe card. Ingredients on the left, steps on the right.
#set page(paper: "a5", margin: 1.5cm)
#set text(size: 10.5pt)

#align(center)[
  #text(size: 22pt, weight: "bold")[Lemon Pancakes]
  #v(2pt)
  #text(fill: gray)[Serves 4 · 15 min prep · 20 min cooking]
]
#v(8pt)

#grid(columns: (1fr, 2fr), gutter: 18pt,
  [
    === Ingredients
    - 200 g flour
    - 2 eggs
    - 300 ml milk
    - 1 tbsp sugar
    - 1 lemon, zest and juice
    - Butter for the pan
  ],
  [
    === Method
    + Whisk the flour, sugar and lemon zest in a bowl.
    + Beat in the eggs and milk until smooth. Rest for 10 minutes.
    + Melt a little butter in a hot pan and pour in a ladle of batter.
    + Cook until bubbles appear, flip, and cook one more minute.
    + Serve with lemon juice and a sprinkle of sugar.
  ],
)

#v(1fr)
#block(fill: rgb("#fef9c3"), inset: 10pt, radius: 6pt, width: 100%)[
  *Tip:* add blueberries to the batter for a summer version.
]
