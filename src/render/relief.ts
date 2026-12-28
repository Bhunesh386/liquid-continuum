import * as T from 'three'
export async function relief(signal: AbortSignal, name = 'relief') {
  const response = await fetch('/assets/' + name + '.webp', { signal })
  if (!response.ok) throw Error('Relief texture')
  const bitmap = await createImageBitmap(await response.blob())
  if (signal.aborted) {
    bitmap.close()
    throw signal.reason
  }
  const texture = new T.Texture(bitmap)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  texture.addEventListener('dispose', () => bitmap.close())
  return texture
}
