/** Render an element to a PNG and share it (phone share sheet) or download it. Returns false on failure. */
export async function shareElementAsImage(el: HTMLElement, filename: string, title: string): Promise<boolean> {
  try {
    const { toBlob } = await import('html-to-image')
    const blob = await toBlob(el, { pixelRatio: 2, cacheBust: true })
    if (!blob) throw new Error('no image')
    const file = new File([blob], filename, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title })
        return true
      } catch (e) {
        if ((e as Error).name === 'AbortError') return true
      }
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    return false
  }
}
