// Recorta a foto em quadrado (um pouco mais para cima, onde costuma ficar o rosto) e reduz.
export async function squarePhoto(file, size = 360) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('tipo');
  if (file.size > 15 * 1024 * 1024) throw new Error('tamanho');
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), side = Math.min(img.width, img.height);
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) * .3, side, side, 0, 0, size, size);
  img.close(); return c.toDataURL('image/jpeg', .86);
}
export const isPhoto = p => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p || '');
