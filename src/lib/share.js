// A document's text, compressed into a URL-safe code for a share link (#share=<code>). No server involved.
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'

export function encodeShare(text) {
  const bytes = deflateSync(strToU8(text), { level: 9 })
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// null when the code is damaged (cut off when pasted, for example).
export function decodeShare(code) {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'))
    return strFromU8(inflateSync(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
  } catch {
    return null
  }
}
