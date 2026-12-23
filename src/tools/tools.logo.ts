// The business logo for the web documents. It never leaves the browser: it is
// read from the file, scaled down, and kept in localStorage as a data URL, the
// same place the draft lives. One logo serves every generator page.

/** Big enough to print sharply on the document, small enough to store. */
export const LOGO_MAX_WIDTH = 480
export const LOGO_MAX_HEIGHT = 200

/** localStorage is a few MB in total, and the draft shares it. */
export const LOGO_MAX_STORED_BYTES = 250_000

/** What we are willing to read before scaling. */
export const LOGO_MAX_SOURCE_BYTES = 10_000_000

export type LogoError = 'type' | 'size' | 'read'

/** Scale to fit the box, never up: a small logo stays its own size. */
export const logoTargetSize = (
  width: number,
  height: number,
): { width: number; height: number } => {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 }
  const scale = Math.min(LOGO_MAX_WIDTH / width, LOGO_MAX_HEIGHT / height, 1)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Only an image data URL may reach the document's src attribute. */
export const isLogoDataUrl = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(value)

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('read'))
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.readAsDataURL(file)
  })

const loadImage = (dataUrl: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onerror = () => reject(new Error('read'))
    image.onload = () => resolve(image)
    image.src = dataUrl
  })

/**
 * A picked file as a scaled-down data URL. Rejects with a {@link LogoError}
 * message so the page can say which rule the file broke.
 */
export const logoFromFile = async (file: File): Promise<string> => {
  if (!file.type.startsWith('image/')) throw new Error('type')
  if (file.size > LOGO_MAX_SOURCE_BYTES) throw new Error('size')

  const source = await readAsDataUrl(file)
  // An SVG has no pixels to resample, and canvas would rasterize it badly.
  if (file.type === 'image/svg+xml') {
    if (source.length > LOGO_MAX_STORED_BYTES) throw new Error('size')
    return source
  }

  const image = await loadImage(source)
  const size = logoTargetSize(image.naturalWidth, image.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('read')
  context.drawImage(image, 0, 0, size.width, size.height)

  // PNG keeps a transparent background, which most logos have; WebP is the
  // fallback when the PNG lands over the storage budget.
  const png = canvas.toDataURL('image/png')
  if (png.length <= LOGO_MAX_STORED_BYTES) return png
  const webp = canvas.toDataURL('image/webp', 0.9)
  if (webp.length > LOGO_MAX_STORED_BYTES) throw new Error('size')
  return webp
}
