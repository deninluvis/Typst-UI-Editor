#set page(paper: "a4", margin: 2cm)
#set text(size: 10.5pt)

// Change these, then edit the items below.
#let currency = "€"
#let tax-rate = 0.20
#let items = (
  ("Website design", 1, 1200.00),
  ("Hosting, 12 months", 12, 15.00),
  ("Logo", 1, 350.00),
)

#let money(x) = currency + " " + str(calc.round(x, digits: 2))

#grid(
  columns: (1fr, auto),
  [
    #text(size: 22pt, weight: "bold")[Invoice] \
    No. 2026-001 \
    Date: #datetime.today().display("[day] [month repr:long] [year]")
  ],
  align(right)[
    *Your Business* \
    Street 1 \
    City, Country \
    you\@example.com
  ],
)

#v(1cm)
*Bill to* \
Client Name \
Company \
Street 2, City

#v(8mm)
#let subtotal = items.map(((_, qty, price)) => qty * price).sum()
#table(
  columns: (1fr, auto, auto, auto),
  align: (left, right, right, right),
  stroke: none,
  inset: 7pt,
  table.header([*Description*], [*Qty*], [*Price*], [*Amount*]),
  table.hline(),
  ..items.map(((name, qty, price)) => (name, str(qty), money(price), money(qty * price))).flatten(),
  table.hline(),
  [], [], [Subtotal], money(subtotal),
  [], [], [Tax (#(tax-rate * 100)%)], money(subtotal * tax-rate),
  [], [], [*Total*], [*#money(subtotal * (1 + tax-rate))*],
)

#v(1cm)
Please pay within 30 days to IBAN XX00 0000 0000 0000. Thank you for your business!
