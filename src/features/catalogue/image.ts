import { RuleError } from '../../domain/errors'

// Réduit la photo avant de la stocker : localStorage est limité à environ 5 Mo.
export async function shrinkImage(file: File, maxWidth = 320) {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new RuleError('Cette image ne peut pas être lue. Essayez un fichier JPEG ou PNG.')
  }
  const scale = Math.min(1, maxWidth / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}
