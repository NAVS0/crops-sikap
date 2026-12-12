export function loadImg(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('The photo could not be read. Try another file.'))
    img.src = URL.createObjectURL(file)
  })
}

// Validation: returns a message if the photo is blank, too dark or too bright, else ''
export function checkQuality(img) {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const x = c.getContext('2d')
  x.drawImage(img, 0, 0, 32, 32)
  const d = x.getImageData(0, 0, 32, 32).data
  const v = []
  let sum = 0
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    v.push(y)
    sum += y
  }
  const mean = sum / v.length
  const sd = Math.sqrt(v.reduce((a, y) => a + (y - mean) ** 2, 0) / v.length)
  if (mean < 25) return 'The photo is too dark. Take it again in daylight.'
  if (mean > 240) return 'The photo is too bright. Take it again in shade or softer light.'
  if (sd < 8) return 'The photo looks blank or blurred. Take it again closer to the affected part.'
  return ''
}

// Resize to at most 1024 px on the long side and re-encode as JPEG
export function shrink(img) {
  const max = 1024
  const s = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not prepare the photo.'))), 'image/jpeg', 0.82)
  )
}
