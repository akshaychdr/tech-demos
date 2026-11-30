import * as THREE from 'three'
import type { SatelliteState } from '@/domain/types'

export type SkyDomeHandle = {
  render: (states: SatelliteState[], yaw: number, pitch: number) => void
  resize: (w: number, h: number) => void
  dom: HTMLCanvasElement
  dispose: () => void
}

export function createSkyDome(w: number, h: number): SkyDomeHandle {
  const canvas = document.createElement('canvas')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h, false)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x050810)

  const camera = new THREE.PerspectiveCamera(70, w / h, 0.1, 500)
  const R = 50
  const group = new THREE.Group()
  scene.add(group)

  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(makeStars(800), 3),
    ),
    new THREE.PointsMaterial({ color: 0x99aac4, size: 0.15, transparent: true, opacity: 0.8 }),
  )
  group.add(stars)

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(R, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x0a1422, side: THREE.BackSide, wireframe: true, transparent: true, opacity: 0.25 }),
  )
  group.add(dome)

  const dotGeo = new THREE.SphereGeometry(0.2, 8, 8)

  return {
    dom: canvas,
    resize(nw: number, nh: number) {
      renderer.setSize(nw, nh, false)
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
    },
    render(states: SatelliteState[], yaw: number, pitch: number) {
      while (group.children.length > 2) group.remove(group.children[2]!)
      camera.position.set(0, 0, 0)
      camera.rotation.order = 'YXZ'
      camera.rotation.y = THREE.MathUtils.degToRad(yaw)
      camera.rotation.x = THREE.MathUtils.degToRad(pitch)
      for (const s of states) {
        if (s.elevation < 0) continue
        const az = THREE.MathUtils.degToRad(s.azimuth)
        const el = THREE.MathUtils.degToRad(s.elevation)
        const mesh = new THREE.Mesh(
          dotGeo,
          new THREE.MeshBasicMaterial({
            color: s.highlighted ? 0xffe08a : 0x7ec8ff,
          }),
        )
        mesh.position.set(
          R * 0.95 * Math.cos(el) * Math.sin(az),
          R * 0.95 * Math.sin(el),
          R * 0.95 * Math.cos(el) * Math.cos(az),
        )
        group.add(mesh)
      }
      renderer.render(scene, camera)
    },
    dispose() {
      renderer.dispose()
    },
  }
}

function makeStars(n: number): number[] {
  const arr: number[] = []
  for (let i = 0; i < n; i++) {
    const u = Math.random()
    const v = Math.random()
    const theta = 2 * Math.PI * u
    const phi = Math.acos(2 * v - 1)
    const r = 48 + Math.random() * 4
    arr.push(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi))
  }
  return arr
}