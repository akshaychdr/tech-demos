import type { Catalog } from '@/domain/types'

const BASE = import.meta.env.BASE_URL

async function inflateGzip(buf: ArrayBuffer): Promise<Catalog> {
  const ds = new DecompressionStream('gzip')
  const inflated = await new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer()
  return JSON.parse(new TextDecoder().decode(inflated)) as Catalog
}

export async function loadCatalog(): Promise<Catalog> {
  const gzUrl = `${BASE}data/catalog.json.gz`
  try {
    const res = await fetch(gzUrl)
    if (res.ok) {
      const buf = await res.arrayBuffer()
      return await inflateGzip(buf)
    }
  } catch {
    /* try plain */
  }
  const plain = await fetch(`${BASE}data/catalog.json`)
  if (!plain.ok) throw new Error('Catalog missing — run bun run fetch-catalog')
  return (await plain.json()) as Catalog
}