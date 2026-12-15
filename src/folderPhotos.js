// Фото из папки «rasmlar»: rasmlar/<id машины>/1.jpg, 2.jpg, ...
// Положите фото в папку машины — сайт сам покажет их (первое по имени — главное).
// Работает при `npm run dev` и `npm run build` (Vite собирает файлы автоматически).
let files = {}
try {
  files = import.meta.glob('/rasmlar/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' })
} catch { /* сборка без Vite — папка не используется */ }

const byCar = {}
for (const [path, url] of Object.entries(files || {})) {
  const [, id, name] = path.match(/\/rasmlar\/([^/]+)\/([^/]+)$/) || []
  if (!id) continue
  ;(byCar[id] ||= []).push({ name, url })
}
for (const id in byCar) byCar[id] = byCar[id].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map((x) => x.url)

export function withFolderPhotos(car) {
  const list = byCar[car?.id]
  if (!list?.length) return car
  return { ...car, img: list[0], imgs: list.slice(1, 15) }
}
