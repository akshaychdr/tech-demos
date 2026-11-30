/**
 * Fetches CelesTrak GP catalogs at build time and writes a slim gzip JSON for static hosting.
 */
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

const GROUPS = ['active', 'stations', 'visual'] as const
const OUT_DIR = path.join(import.meta.dirname, '../public/data')

type SlimSat = {
  n: number
  name: string
  t1: string
  t2: string
  group: string
}

async function fetchGroupTle(group: string): Promise<string> {
  const url = `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=tle`
  let lastStatus = 0
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'tech-demos-look-up/1.0 (build-time snapshot)' },
    })
    lastStatus = res.status
    if (res.ok) return res.text()
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)))
  }
  throw new Error(`CelesTrak ${group}: HTTP ${lastStatus}`)
}

function parseTle(text: string, group: string): SlimSat[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const out: SlimSat[] = []
  for (let i = 0; i + 2 < lines.length; ) {
    const name = lines[i]!
    const t1 = lines[i + 1]!
    const t2 = lines[i + 2]!
    if (!t1.startsWith('1 ') || !t2.startsWith('2 ')) {
      i += 1
      continue
    }
    const n = Number(t2.slice(2, 7))
    out.push({ n, name: name.trim(), t1, t2, group })
    i += 3
  }
  return out
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const byId = new Map<number, SlimSat>()
  const groupCounts: Record<string, number> = {}

  for (const group of GROUPS) {
    const raw = await fetchGroupTle(group)
    const slimmed = parseTle(raw, group)
    groupCounts[group] = slimmed.length
    for (const s of slimmed) {
      const prev = byId.get(s.n)
      if (!prev) {
        byId.set(s.n, s)
        continue
      }
      if (group === 'stations' || group === 'visual') {
        prev.group = group
        prev.name = s.name
        prev.t1 = s.t1
        prev.t2 = s.t2
      }
    }
  }

  const catalog = {
    fetchedAt: new Date().toISOString(),
    groupCounts,
    count: byId.size,
    satellites: [...byId.values()].sort((a, b) => a.n - b.n),
  }

  const json = JSON.stringify(catalog)
  await writeFile(path.join(OUT_DIR, 'catalog.json'), json)
  const gz = gzipSync(Buffer.from(json, 'utf8'), { level: 9 })
  await writeFile(path.join(OUT_DIR, 'catalog.json.gz'), gz)

  const sizeKb = (gz.byteLength / 1024).toFixed(1)
  console.log(`Wrote ${catalog.count} satellites (${sizeKb} KiB gz) → public/data/`)
}

main().catch((e) => {
  console.error(e)
  const existing = path.join(OUT_DIR, 'catalog.json.gz')
  if (existsSync(existing)) {
    console.warn('Keeping existing catalog snapshot')
    process.exit(0)
  }
  process.exit(1)
})