import { test } from 'node:test'
import assert from 'node:assert/strict'
import { codeRanges } from './spell.js'

const code = (text) => codeRanges(text).map(([a, b]) => text.slice(a, b))

test('a #set, #show, #let or #import line is code to its end', () => {
  assert.deepEqual(code('#set page(paper: "a4", margin: 2cm)\nHello wrld'), ['#set page(paper: "a4", margin: 2cm)'])
  assert.deepEqual(code('#import "@preview/cetz:0.3.4": canvas'), ['#import "@preview/cetz:0.3.4": canvas'])
})

test('a function call skips its arguments but keeps its [content] checked', () => {
  assert.deepEqual(code('See #link("https://typst.app")[the docs] now.'), ['#link("https://typst.app")'])
  assert.deepEqual(code('#text(fill: red, size: 12pt)[Red wrds]'), ['#text(fill: red, size: 12pt)'])
  assert.deepEqual(code('#align(center, rect(width: 50%))'), ['#align(center, rect(width: 50%))'])
})

test('math, raw text, labels, references and bare links are code', () => {
  assert.deepEqual(code('Area $pi r^2$ here'), ['$pi r^2$'])
  assert.deepEqual(code('Use `npm i` now'), ['`npm i`'])
  assert.deepEqual(code('```js\nlet x\n```\ndone'), ['```js\nlet x\n```'])
  assert.deepEqual(code('= Intro <intro>\nSee @intro and https://typst.app.'), ['<intro>', '@intro', 'https://typst.app'])
})

test('prose, headings, lists and comments are left to the spell checker', () => {
  assert.deepEqual(code('= My heading\n- a list item\n// a comment\nPlain *bold* _italic_ text.'), [])
})

test('an unclosed bracket or dollar runs to the end without throwing', () => {
  assert.deepEqual(code('#rect(width: 1'), ['#rect(width: 1'])
  assert.deepEqual(code('Price $5 only'), ['$5 only'])
})
