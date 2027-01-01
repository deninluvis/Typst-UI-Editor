// An invitation or event card. Change the colours, text and details.
#let rose = rgb("#db2777")
#set page(paper: "a6", margin: 1cm, fill: rgb("#fdf2f8"))
#set text(size: 10pt)
#set align(center)

#v(1fr)
#text(size: 9pt, tracking: 2pt, fill: rose)[YOU'RE INVITED]
#v(4pt)
#text(size: 24pt, style: "italic")[Maya's 30th Birthday]
#v(6pt)
#line(length: 40%, stroke: 0.6pt + rose)
#v(6pt)
*Saturday, 14 June* \
7 pm until late
#v(6pt)
The Garden Room \
12 River Street
#v(1fr)
#text(size: 8pt, fill: gray)[Please reply by 1 June]
