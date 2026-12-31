// Stored files are data URLs; these turn them back into bytes or text without a network round trip.
export const dataUrlBytes = (url) => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
export const dataUrlText = (url) => new TextDecoder().decode(dataUrlBytes(url))

export function bytesDataUrl(bytes, type = 'application/octet-stream') {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return `data:${type};base64,${btoa(s)}`
}

export const readDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

export function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

// Opens the browser's file picker; resolves with the chosen File (or every chosen File with `multiple`).
export function pickFile(accept, multiple = false) {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, multiple })
    input.onchange = () => input.files[0] && resolve(multiple ? [...input.files] : input.files[0])
    input.click()
  })
}
