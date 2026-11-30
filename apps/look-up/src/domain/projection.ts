import * as THREE from 'three'

/** Project observer-relative az/el (deg) to normalized screen [0,1] using matched camera attitude. */
export function azElToScreen(
  azDeg: number,
  elDeg: number,
  headingDeg: number,
  pitchDeg: number,
  fovVerticalDeg: number,
  aspect: number,
): { x: number; y: number; inView: boolean } {
  const R = 40
  const az = THREE.MathUtils.degToRad(azDeg)
  const el = THREE.MathUtils.degToRad(elDeg)
  const local = new THREE.Vector3(
    Math.cos(el) * Math.sin(az),
    Math.sin(el),
    Math.cos(el) * Math.cos(az),
  ).multiplyScalar(R)

  const dome = new THREE.Object3D()
  dome.rotation.order = 'YXZ'
  dome.rotation.y = THREE.MathUtils.degToRad(-headingDeg)
  dome.rotation.x = THREE.MathUtils.degToRad(pitchDeg - 90)
  dome.add(new THREE.Object3D())
  dome.children[0]!.position.copy(local)
  dome.updateMatrixWorld(true)
  const world = new THREE.Vector3()
  dome.children[0]!.getWorldPosition(world)

  const camera = new THREE.PerspectiveCamera(fovVerticalDeg, aspect, 0.1, 200)
  camera.position.set(0, 0, 0)
  camera.lookAt(0, 0, -1)
  camera.updateMatrixWorld(true)

  const ndc = world.clone().project(camera)
  const inView = ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) <= 1.05 && Math.abs(ndc.y) <= 1.05
  return { x: (ndc.x + 1) / 2, y: (1 - ndc.y) / 2, inView }
}