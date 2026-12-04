// Scripting palette: snippets for variables, functions, rules, control flow, counters and state.
const item = (title, before, after = '', placeholder = '') => ({ title, before, after, placeholder })
const line = (title, code) => item(title, `\n${code}\n`)

export const SCRIPT_GROUPS = [
  {
    name: 'Variables & functions',
    items: [
      line('Variable', '#let title = [My title]\n#title'),
      line('Number variable', '#let total = 3 * 4\nTotal: #total'),
      line('Function', '#let greet(name) = [Hello, #name!]\n#greet("World")'),
      line('Function with default', '#let note(body, colour: blue) = text(fill: colour)[#body]\n#note[Remember this]'),
      line('Array', '#let fruits = ("apple", "pear", "plum")\n#fruits.join(", ")'),
      line('Dictionary', '#let person = (name: "Ann", age: 30)\n#person.name is #person.age.'),
      line('Code block', '#{\n  let x = 1 + 2\n  [Result: #x]\n}'),
      line('Maths with calc', '#calc.round(calc.pi, digits: 3)'),
      line("Today's date", '#datetime.today().display("[day] [month repr:long] [year]")'),
    ],
  },
  {
    name: 'Rules',
    items: [
      line('Set rule', '#set text(font: "New Computer Modern")'),
      line('Numbered headings', '#set heading(numbering: "1.")'),
      line('Show: style headings', '#show heading: set text(fill: blue)'),
      line('Show: custom headings', '#show heading.where(level: 1): it => align(center, smallcaps(it.body))'),
      line('Show: replace a word', '#show "Typst": name => box[*#name*]'),
      line('Show: colour numbers', '#show regex("\\\\d+"): set text(fill: red)'),
      line('Show: underline links', '#show link: underline'),
      line('Show: whole document', '#show: rest => columns(2, rest)'),
      line('Template function', '#let report(title: none, body) = {\n  set page(numbering: "1")\n  align(center, text(17pt)[*#title*])\n  body\n}\n#show: report.with(title: [Report])'),
    ],
  },
  {
    name: 'Control flow',
    items: [
      line('If / else', '#let score = 72\n#if score >= 50 [Passed] else [Failed]'),
      line('For loop', '#for i in range(1, 4) [Item #i. ]'),
      line('Loop over array', '#for (i, name) in ("Ann", "Ben").enumerate() [#(i + 1). #name \\ ]'),
      line('Loop over dictionary', '#for (key, value) in (a: 1, b: 2) [#key = #value; ]'),
      line('While loop', '#{\n  let n = 3\n  while n > 0 {\n    [#n ]\n    n -= 1\n  }\n}'),
      line('Table from data', '#let rows = (("Ann", 92), ("Ben", 88))\n#table(columns: 2, ..rows.flatten().map(str))'),
    ],
  },
  {
    name: 'Counters & state',
    items: [
      line('Page number', '#context counter(page).display()'),
      line('Page X of Y', '#context [Page #counter(page).display() of #counter(page).final().first()]'),
      line('Heading number', '#context counter(heading).display()'),
      line('Own counter', '#let notes = counter("notes")\n#notes.step()\nNote #context notes.display()'),
      line('State', '#let mood = state("mood", "calm")\n#mood.update("happy")\n#context mood.get()'),
      line('Count headings', '#context [This document has #query(heading).len() headings.]'),
      line('Measure size', '#context [Width: #measure([Hello]).width]'),
      line('Current page', '#context [This is page #here().page().]'),
    ],
  },
]
