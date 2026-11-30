import * as THREE from 'three'
import type { SatelliteState } from '@/domain/types'
import { labelForSatellite } from '@/domain/highlights'

export type ArOverlayHandle = {
  setFov: (vDeg: number) => void
  setOrientation: (headingDeg: number, pitchDeg: number) => void
  render: (states: SatelliteState[], selected: number | null) => void
  resize: (w: number, h: number) => void
  dispose: () => void
  dom: HTMLCanvasElement
}

const CELESTIAL_R = 40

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

  const dotGeo = new THREE.SphereGeometry(0.08, 10, 10)
  const trailGeo = new THREE.BufferGeometry()
  const pools = new Map<number, { mesh: THREE.Mesh; trail: THREE.Line; label?: THREE.Sprite }>()

  const horizon = new THREE.Mesh(
    new THREE.RingGeometry(CELESTIAL_R * 0.92, CELESTIAL_R, 64),
    new THREE.MeshBasicMaterial({ color: 0x5eb8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  )
  horizon.rotation.x = -Math.PI / 2
  scene.add(horizon)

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
        if (s.elevation < 0) continue
        seen.add(s.norad)
        let pool = pools.get(s.norad)
        if (!pool) {
          const mat = new THREE.MeshBasicMaterial({
            color: s.highlighted ? 0xfff1a8 : 0x8ed8ff,
            transparent: true,
            opacity: s.visible ? 1 : 0.55,
          })
          const mesh = new THREE.Mesh(dotGeo, mat)
          dome.add(mesh)
          const trailMat = new THREE.LineBasicMaterial({
            color: s.highlighted ? 0xffd866 : 0x66b8ff,
            transparent: true,
            opacity: 0.45,
          })
          const trail = new THREE.Line(trailGeo, trailMat)
          dome.add(trail)
          pool = { mesh, trail }
          pools.set(s.norad, pool)
        }
        const pos = azElToVec(s.azimuth, s.elevation)
        pool.mesh.position.copy(pos)
        const mat = pool.mesh.material as THREE.MeshBasicMaterial
        mat.opacity = s.visible ? 1 : s.highlighted ? 0.9 : 0.5
        mat.color.setHex(s.highlighted ? 0xfff1a8 : s.visible ? 0xa8e8ff : 0x5a7a9a)
        pool.mesh.scale.setScalar(s.highlighted ? 1.8 : 1)

        const label = labelForSatellite(s.name, s.norad)
        if (label && (s.highlighted || s.visible)) {
          if (!pool.label) {
            const sprite = makeTextSprite(label)
            dome.add(sprite)
            pool.label = sprite
          }
          pool.label.position.copy(pos.clone().multiplyScalar(1.04))
          pool.label.visible = true
        } else if (pool.label) pool.label.visible = false

        if (selected === s.norad) {
          pool.mesh.scale.setScalar(2.4)
        }
      }
      for (const [id, p] of pools) {
        if (!seen.has(id)) {
          p.mesh.visible = false
          p.trail.visible = false
          if (p.label) p.label.visible = false
        } else {
          p.mesh.visible = true
        }
      }
      renderer.render(scene, camera)
    },
    dispose() {
      renderer.dispose()
    },
  }
}

function makeTextSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = 256
  canvas.height = 64
  ctx.fillStyle = 'rgba(0,0,0,0)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.font = '500 28px "Space Grotesk", system-ui, sans-serif'
  ctx.fillStyle = 'rgba(230,245,255,0.95)'
  ctx.textAlign = 'center'
  ctx.fillText(text, 128, 40)
  const tex = new THREE.CanvasTexture(canvas)
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(4, 1, 1)
  return sprite
}