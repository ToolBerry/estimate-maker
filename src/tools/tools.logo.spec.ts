import { describe, expect, it } from 'vitest'

import { LOGO_MAX_HEIGHT, LOGO_MAX_WIDTH, isLogoDataUrl, logoTargetSize } from './tools.logo'

describe('logoTargetSize', () => {
  it('leaves a small logo alone', () => {
    expect(logoTargetSize(200, 80)).toEqual({ width: 200, height: 80 })
  })

  it('fits a wide logo to the width and keeps its shape', () => {
    const size = logoTargetSize(2400, 600)
    expect(size.width).toBe(LOGO_MAX_WIDTH)
    expect(size.height).toBe(Math.round((LOGO_MAX_WIDTH * 600) / 2400))
  })

  it('fits a tall logo to the height', () => {
    const size = logoTargetSize(600, 2400)
    expect(size.height).toBe(LOGO_MAX_HEIGHT)
    expect(size.width).toBeLessThanOrEqual(LOGO_MAX_WIDTH)
  })

  it('survives a zero-sized image', () => {
    expect(logoTargetSize(0, 0)).toEqual({ width: 0, height: 0 })
  })
})

describe('isLogoDataUrl', () => {
  it('accepts the image types we store', () => {
    expect(isLogoDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    expect(isLogoDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBe(true)
  })

  it('rejects anything that is not an image data URL', () => {
    // A tampered stored value must never reach the document's src.
    expect(isLogoDataUrl('javascript:alert(1)')).toBe(false)
    expect(isLogoDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false)
    expect(isLogoDataUrl('https://example.com/logo.png')).toBe(false)
    expect(isLogoDataUrl('data:image/png;base64,"><script>alert(1)</script>')).toBe(false)
    expect(isLogoDataUrl(null)).toBe(false)
  })
})
