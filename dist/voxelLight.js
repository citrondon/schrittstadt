import * as T from './vendor/three.module.min.js'

// Instanced, softly edged patches keep the contact shadows affordable even on
// integrated graphics. No shadow maps or individual point lights per house.
export function streetLight(scene) {
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) / size) * 2 - 1,
      z = ((Math.floor(i / size) + 0.5) / size) * 2 - 1
    const a = Math.max(0, 1 - x * x - z * z)
    pixels.set([255, 255, 255, Math.round(a * a * 255)], i * 4)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const plane = new T.PlaneGeometry(1, 1)
  const matrix = new T.Matrix4(),
    tint = new T.Color()
  const floor = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2)
  const pos = new T.Vector3(),
    scale = new T.Vector3()
  const shadows = [],
    moving = [],
    pools = [],
    bulbs = []
  function layer(opacity, light = false) {
    const material = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity,
      blending: light ? T.AdditiveBlending : T.NormalBlending,
    })
    let mesh
    function draw(list, rotation = floor) {
      if (!list.length) {
        if (mesh) mesh.count = 0
        return
      }
      if (!mesh || list.length > mesh.instanceMatrix.count) {
        if (mesh) {
          scene.remove(mesh)
          mesh.dispose()
        }
        mesh = new T.InstancedMesh(plane, material, list.length + 32)
        mesh.frustumCulled = false
        mesh.renderOrder = light ? 2 : 1
        scene.add(mesh)
      }
      mesh.count = list.length
      for (let i = 0; i < list.length; i++) {
        const [x, y, z, w, d, color] = list[i]
        mesh.setMatrixAt(i, matrix.compose(pos.set(x, y, z), rotation, scale.set(w, d, 1)))
        mesh.setColorAt(i, tint.set(color))
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
    return {
      draw,
      dispose() {
        if (mesh) {
          scene.remove(mesh)
          mesh.dispose()
        }
        material.dispose()
      },
    }
  }
  const fixed = layer(0.49),
    feet = layer(0.62),
    lights = layer(0.46, true),
    halos = layer(0.34, true)
  const ink = '#231932'
  return {
    clear() {
      shadows.length = moving.length = pools.length = bulbs.length = 0
    },
    shade(x, z, width, depth) {
      shadows.push([x + width * 0.075, 0.031, z - depth * 0.058, width * 1.95, depth * 1.75, ink])
    },
    lamp(x, z, quality) {
      pools.push([x, 0.035, z, 2.4, 2.4, '#ffb64f'])
      if (quality > 0) bulbs.push([x, 1.005, z, 0.85, 0.85, '#ffbe54'])
    },
    doorstep(x, z) {
      pools.push([x, 0.034, z + 0.51, 1.36, 1.05, '#e89335'])
    },
    bake() {
      fixed.draw(shadows)
      lights.draw(pools)
    },
    foot(x, z, width = 0.55) {
      moving.push([x + 0.025, 0.032, z - 0.015, width, width * 0.8, ink])
    },
    draw(eye) {
      feet.draw(moving)
      moving.length = 0
      halos.draw(bulbs, eye.quaternion)
    },
    dispose() {
      for (const batch of [fixed, feet, lights, halos]) batch.dispose()
      map.dispose()
      plane.dispose()
    },
  }
}
