// Draw & layout palette: each item wraps the selection (when it takes content) or inserts at the cursor.
const item = (title, before, after = '', placeholder = '') => ({ title, before, after, placeholder })
const wrapping = (title, open) => item(title, open, ']', 'text')

export const DRAW_GROUPS = [
  {
    name: 'Shapes',
    items: [
      wrapping('Rectangle', '#rect(width: 4cm, height: 2cm, fill: aqua.lighten(60%))['),
      item('Square', '#square(size: 2cm, fill: orange.lighten(60%))'),
      item('Circle', '#circle(radius: 1cm, fill: green.lighten(60%))'),
      item('Ellipse', '#ellipse(width: 4cm, height: 2cm, fill: purple.lighten(60%))'),
      item('Line', '#line(length: 100%)'),
      item('Angled line', '#line(start: (0pt, 0pt), end: (3cm, 1cm), stroke: 1pt)'),
      item('Triangle', '#polygon(fill: blue.lighten(60%), (0pt, 2cm), (1cm, 0pt), (2cm, 2cm))'),
      item('Hexagon', '#polygon.regular(size: 2cm, vertices: 6, fill: teal.lighten(60%))'),
      item('Curve', '#curve(stroke: blue + 1.5pt, curve.move((0pt, 1cm)), curve.cubic((1cm, -1cm), (2cm, 3cm), (3cm, 1cm)))'),
    ],
  },
  {
    name: 'Colours & strokes',
    items: [
      wrapping('RGB colour text', '#text(fill: rgb("#1e88e5"))['),
      wrapping('Dashed border', '#rect(stroke: (paint: blue, thickness: 1.5pt, dash: "dashed"), inset: 8pt)['),
      wrapping('Rounded box', '#rect(radius: 8pt, inset: 10pt, fill: luma(240), stroke: none)['),
      item('Dotted line', '#line(length: 100%, stroke: (paint: gray, dash: "dotted"))'),
      item('Thick line', '#line(length: 100%, stroke: 3pt + red)'),
      item('Linear gradient', '#rect(width: 100%, height: 1cm, fill: gradient.linear(blue, purple))'),
      item('Radial gradient', '#circle(radius: 1cm, fill: gradient.radial(yellow, red))'),
      item('Rainbow gradient', '#circle(radius: 1cm, fill: gradient.conic(..color.map.rainbow))'),
      item('Striped pattern', '#rect(width: 3cm, height: 2cm, fill: tiling(size: (8pt, 8pt))[#line(start: (0pt, 0pt), end: (8pt, 8pt))])'),
      wrapping('Gradient text', '#text(fill: gradient.linear(red, blue))['),
    ],
  },
  {
    name: 'Layout',
    items: [
      wrapping('Inline box', '#box(stroke: 0.5pt, inset: 4pt)['),
      wrapping('Block', '#block(fill: luma(240), inset: 10pt, radius: 4pt, width: 100%)['),
      item('Two-column grid', '#grid(\n  columns: (1fr, 1fr),\n  gutter: 12pt,\n  [Left],\n  [Right],\n)'),
      item('Three-column grid', '#grid(\n  columns: 3,\n  gutter: 8pt,\n  [A], [B], [C],\n  [D], [E], [F],\n)'),
      item('Stack', '#stack(dir: ltr, spacing: 8pt, [A], [B], [C])'),
      wrapping('Columns', '#columns(2)['),
      wrapping('Place (float)', '#place(top + right, dx: -1cm, dy: 1cm)['),
      wrapping('Padding', '#pad(x: 2cm)['),
      wrapping('Centre on page', '#align(center + horizon)['),
      wrapping('Hide', '#hide['),
      item('Dot leaders', '#box(width: 1fr, repeat[.])'),
    ],
  },
  {
    name: 'Transforms',
    items: [
      wrapping('Rotate', '#rotate(15deg, reflow: true)['),
      wrapping('Scale', '#scale(150%, reflow: true)['),
      wrapping('Mirror', '#scale(x: -100%)['),
      wrapping('Move', '#move(dx: 1cm, dy: -4pt)['),
      wrapping('Skew', '#skew(ax: -12deg)['),
    ],
  },
]
