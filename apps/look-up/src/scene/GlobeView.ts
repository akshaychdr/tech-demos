import * as THREE from 'three'
import type { SatelliteState } from '@/domain/types'

export type GlobeHandle = {
  render: (states: SatelliteState[]) => void
  resize: (w: number, h: number) => void
  dom: HTMLCanvasElement
  dispose: () => void
}

export function createGlobeView(w: number, h: number): GlobeHandle {
  const canvas = document.createElement('canvas')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(w, h, false)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x03060c)

  const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100)
  camera.position.set(0, 0, 3.2)

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 64),
    new THREE.MeshPhongMaterial({ color: 0x1a3a52, emissive: 0x0a1a28, shininess: 8 }),
  )
  scene.add(earth)
  const light = new THREE.DirectionalLight(0xaaccff, 1.2)
  light.position.set(2, 1, 2)
  scene.add(light, new THREE.AmbientLight(0x223344, 0.8))

  const group = new THREE.Group()
  scene.add(group)

  let spin = 0

  const animate = () => {
    spin += 0.0015
    earth.rotation.y = spin
    group.rotation.y = spin
  }

  return {
    dom: canvas,
    resize(nw: number, nh: number) {
      renderer.setSize(nw, nh, false)
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
    },
    render(states: SatelliteState[]) {
      while (group.children.length) group.remove(group.children[0]!)
      const cap = states.slice(0, 400)
      for (const s of cap) {
        const alt = 1 + s.altKm / 6378
        const az = THREE.MathUtils.degToRad(s.azimuth)
        const el = THREE.MathUtils.degToRad(s.elevation)
        const x = alt * Math.cos(el) * Math.sin(az)
        const y = alt * Math.sin(el)
        const z = alt * Math.cos(el) * Math.cos(az)
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(s.highlighted ? 0.02 : 0.008, 6, 6),
          new THREE.MeshBasicMaterial({ color: s.highlighted ? 0xffd888 : 0x6ec8ff }),
        )
        dot.position.set(x, y, z)
        group.add(dot)
      }
      animate()
      renderer.render(scene, camera)
    },
    dispose() {
      renderer.dispose()
    },
  }
}