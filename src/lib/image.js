// Phone photos are often 4000 px and several MB: shrink them before they go into the project.
export const MAX_IMAGE = 2000

export function fitSize(width, height, max = MAX_IMAGE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

// JPEG/PNG over MAX_IMAGE px → a smaller JPEG; anything else (SVG, GIF, small images) unchanged.
export async function shrinkImage(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap || Math.max(bitmap.width, bitmap.height) <= MAX_IMAGE) return file
  const { width, height } = fitSize(bitmap.width, bitmap.height)
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}
