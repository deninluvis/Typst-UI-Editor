export function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

// Opens the browser's file picker; resolves with the chosen File.
export function pickFile(accept) {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept })
    input.onchange = () => input.files[0] && resolve(input.files[0])
    input.click()
  })
}
