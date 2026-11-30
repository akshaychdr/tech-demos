import * as THREE from 'three'
import type { SatelliteState } from '@/domain/types'
import { HIGHLIGHT_NORAD } from '@/domain/types'

export type ArOverlayHandle = {
  setFov: (vDeg: number) => void
  setOrientation: (headingDeg: number, pitchDeg: number) => void
  render: (states: SatelliteState[], selected: number | null) => void
  resize: (w: number, h: number) => void
  dispose: () => void
  dom: HTMLCanvasElement
}

const CELESTIAL_R = 40
const TRAIL_LEN = 7

export function createArOverlay(width: number, height: number, fovDeg: number): ArOverlayHandle {
  const canvas = document.createElement('canvas')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height, false)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(fovDeg, width / height, 0.1, 200)
  camera.position.set(0, 0, 0)

  const dome = new THREE.Group()
  scene.add(dome)

  const skyGrid = new THREE.Group()
  dome.add(skyGrid)
  buildAltitudeGrid(skyGrid, CELESTIAL_R)
  buildHorizon(skyGrid, CELESTIAL_R)
  buildCardinals(skyGrid, CELESTIAL_R)

  const dotGeo = new THREE.SphereGeometry(0.07, 12, 12)
  const glowGeo = new THREE.SphereGeometry(0.16, 12, 12)

  const pools = new Map<
    number,
    {
      mesh: THREE.Mesh
      glow: THREE.Mesh
      trail: THREE.Line
      history: THREE.Vector3[]
    }
  >()

  let heading = 0
  let pitch = 45

  function azElToVec(azDeg: number, elDeg: number): THREE.Vector3 {
    const az = THREE.MathUtils.degToRad(azDeg)
    const el = THREE.MathUtils.degToRad(elDeg)
    const x = Math.cos(el) * Math.sin(az)
    const y = Math.sin(el)
    const z = Math.cos(el) * Math.cos(az)
    return new THREE.Vector3(x, y, z).multiplyScalar(CELESTIAL_R)
  }

  type PoolEntry = { mesh: THREE.Mesh; glow: THREE.Mesh; trail: THREE.Line; history: THREE.Vector3[] }
  function updateTrail(pool: PoolEntry, pos: THREE.Vector3) {
    pool.history.push(pos.clone())
    while (pool.history.length > TRAIL_LEN) pool.history.shift()
    if (pool.history.length < 2) return
    const positions = new Float32Array(pool.history.length * 3)
    pool.history.forEach((v, i) => {
      positions[i * 3] = v.x
      positions[i * 3 + 1] = v.y
      positions[i * 3 + 2] = v.z
    })
    pool.trail.geometry.dispose()
    pool.trail.geometry = new THREE.BufferGeometry()
    pool.trail.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  }

  return {
    dom: canvas,
    setFov(vDeg: number) {
      camera.fov = vDeg
      camera.updateProjectionMatrix()
    },
    setOrientation(headingDeg: number, pitchDeg: number) {
      heading = headingDeg
      pitch = pitchDeg
      dome.rotation.order = 'YXZ'
      dome.rotation.y = THREE.MathUtils.degToRad(-heading)
      dome.rotation.x = THREE.MathUtils.degToRad(pitch - 90)
    },
    resize(w: number, h: number) {
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    },
    render(states: SatelliteState[], selected: number | null) {
      const seen = new Set<number>()
      for (const s of states) {
        if (s.elevation < -2) continue
        seen.add(s.norad)
        let pool = pools.get(s.norad)
        if (!pool) {
          const coreMat = new THREE.MeshBasicMaterial({
            color: 0xa8e8ff,
            transparent: true,
            opacity: 0.85,
          })
          const mesh = new THREE.Mesh(dotGeo, coreMat)
          const glowMat = new THREE.MeshBasicMaterial({
            color: 0x66ccff,
            transparent: true,
            opacity: 0.2,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
          const glow = new THREE.Mesh(glowGeo, glowMat)
          const trailMat = new THREE.LineBasicMaterial({
            color: 0x88ccff,
            transparent: true,
            opacity: 0.35,
            blending: THREE.AdditiveBlending,
          })
          const trail = new THREE.Line(new THREE.BufferGeometry(), trailMat)
          dome.add(trail, glow, mesh)
          pool = { mesh, glow, trail, history: [] }
          pools.set(s.norad, pool)
        }

        const pos = azElToVec(s.azimuth, s.elevation)
        pool.mesh.position.copy(pos)
        pool.glow.position.copy(pos)
        updateTrail(pool, pos)

        const bright = s.visible || s.norad === HIGHLIGHT_NORAD.ISS
        const dim = !s.sunlit && s.elevation > 0
        const core = pool.mesh.material as THREE.MeshBasicMaterial
        const gl = pool.glow.material as THREE.MeshBasicMaterial
        const tr = pool.trail.material as THREE.LineBasicMaterial

        if (s.norad === HIGHLIGHT_NORAD.ISS) {
          core.color.setHex(0xffe9a8)
          gl.color.setHex(0xffcc66)
          tr.color.setHex(0xffd888)
        } else if (s.highlighted) {
          core.color.setHex(bright ? 0xe8f4ff : 0x9ab8d8)
          gl.color.setHex(0x66a8ff)
          tr.color.setHex(0x88b8ff)
        } else if (bright) {
          core.color.setHex(0xc8f0ff)
          gl.color.setHex(0x44a8ff)
          tr.color.setHex(0x66b8ff)
        } else {
          core.color.setHex(0x5a7088)
          gl.color.setHex(0x334455)
          tr.color.setHex(0x445566)
        }

        core.opacity = dim ? 0.45 : bright ? 1 : 0.65
        gl.opacity = dim ? 0.08 : bright ? 0.35 : 0.12
        tr.opacity = dim ? 0.15 : bright ? 0.5 : 0.22

        const scale =
          s.norad === selected ? 2.2 : s.norad === HIGHLIGHT_NORAD.ISS ? 1.6 : s.highlighted ? 1.25 : 1
        pool.mesh.scale.setScalar(scale)
        pool.glow.scale.setScalar(scale * (bright ? 1.4 : 1))
      }

      for (const [id, p] of pools) {
        const show = seen.has(id)
        p.mesh.visible = show
        p.glow.visible = show
        p.trail.visible = show && p.history.length > 1
        if (!show) p.history.length = 0
      }
      renderer.render(scene, camera)
    },
    dispose() {
      renderer.dispose()
    },
  }
}

function buildHorizon(group: THREE.Group, R: number) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2
    pts.push(new THREE.Vector3(R * Math.sin(a), 0, R * Math.cos(a)))
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts)
  const line = new THREE.Line(
    geom,
    new THREE.LineBasicMaterial({ color: 0x6ec8ff, transparent: true, opacity: 0.55 }),
  )
  group.add(line)
}

function buildAltitudeGrid(group: THREE.Group, R: number) {
  const elevations = [15, 30, 45, 60]
  for (const elDeg of elevations) {
    const el = THREE.MathUtils.degToRad(elDeg)
    const r = R * Math.cos(el)
    const y = R * Math.sin(el)
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2
      pts.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)))
    }
    const mat = new THREE.LineDashedMaterial({
      color: 0x4a6888,
      transparent: true,
      opacity: 0.22,
      dashSize: 1.2,
      gapSize: 0.8,
    })
    const geom = new THREE.BufferGeometry().setFromPoints(pts)
    const line = new THREE.Line(geom, mat)
    line.computeLineDistances()
    group.add(line)
  }
}

function buildCardinals(group: THREE.Group, R: number) {
  const labels: [string, number][] = [
    ['N', 0],
    ['E', 90],
    ['S', 180],
    ['W', 270],
  ]
  for (const [text, azDeg] of labels) {
    const az = THREE.MathUtils.degToRad(azDeg)
    const pos = new THREE.Vector3(R * 1.06 * Math.sin(az), 0.25, R * 1.06 * Math.cos(az))
    const sprite = makeTextSprite(text, 0.85)
    sprite.position.copy(pos)
    group.add(sprite)
  }
}

function makeTextSprite(text: string, scale: number): THREE.Sprite {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = 128
  canvas.height = 64
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.font = '600 36px "Space Grotesk", system-ui, sans-serif'
  ctx.fillStyle = 'rgba(180, 215, 255, 0.75)'
  ctx.textAlign = 'center'
  ctx.fillText(text, 64, 44)
  const tex = new THREE.CanvasTexture(canvas)
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(2.2 * scale, 1.1 * scale, 1)
  return sprite
}