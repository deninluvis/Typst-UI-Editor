// Typst highlighting for CodeMirror's StreamLanguage. Token names are @codemirror/language tag names.
// shortcut: regex-based, so nested markup (e.g. *bold _italic_*) is coloured as one token; use a real Typst parser if that matters.
export const typstSyntax = {
  startState: () => ({ math: false, raw: false, comment: false }),

  token(stream, state) {
    if (state.comment) {
      state.comment = !stream.skipTo('*/')
      if (!state.comment) stream.pos += 2
      else stream.skipToEnd()
      return 'comment'
    }
    if (state.raw) {
      if (stream.sol() && stream.match(/^\s*```/)) state.raw = false
      else stream.skipToEnd()
      return 'monospace'
    }
    if (stream.match('$')) {
      state.math = !state.math
      return 'keyword'
    }
    if (state.math) {
      if (!stream.skipTo('$')) stream.skipToEnd()
      return 'variableName'
    }
    if (stream.match('//')) {
      stream.skipToEnd()
      return 'comment'
    }
    if (stream.match('/*')) {
      state.comment = true
      return 'comment'
    }
    if (stream.match('```')) {
      state.raw = !stream.skipTo('```')
      if (!state.raw) stream.pos += 3
      else stream.skipToEnd()
      return 'monospace'
    }
    if (stream.sol() && stream.match(/^\s*=+\s.*/)) return 'heading'
    // The start of a [content] block counts as a line start, so `#align(center)[= Title]` is a heading.
    if (stream.string[stream.pos - 1] === '[' && stream.match(/^\s*=+\s[^\]\n]*/)) return 'heading'
    if (stream.sol() && stream.match(/^\s*[-+]\s/)) return 'keyword'
    if (stream.match(/^#[\w.-]+/)) return 'keyword'
    if (stream.match(/^\*[^*\n]+\*/)) return 'strong'
    if (stream.match(/^_[^_\n]+_/)) return 'emphasis'
    if (stream.match(/^`[^`\n]*`/)) return 'monospace'
    if (stream.match(/^"(?:[^"\\]|\\.)*"/)) return 'string'
    if (stream.match(/^<[\w.:-]+>/) || stream.match(/^@[\w.:-]+/)) return 'link'
    stream.next()
    return null
  },
}
