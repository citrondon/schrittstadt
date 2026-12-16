import { streetBuilding, treeModel, verge, fence } from './voxelTown.js'
import { streetLight } from './voxelLight.js'
import { streetRoutes, streetLife } from './voxelWalks.js'
import { residentModel, hostModel, playerModel, hamsterModel, gardenModel } from './voxelLooks.js'
import { hamsterRim } from './looks.js'
import { paints, signboard, flag } from './heraldry.js'
import { buildDistrict, ferris } from './district.js'
import { destinations } from './frontier.js'
import { pname } from './life.js'
import * as T from './vendor/three.module.min.js'
import { xy, point, size, rooms, shades, furniture } from './journey.js'
import { adjacent, path, trainAt } from './rail.js'
import { items, worlds, available, tier } from './city.js'
const biomes = [
  ['#76ae57', '#368261', '#7ac7ed', '#6794ac'],
  ['#507e3d', '#195d48', '#7bcdb5', '#476a69'],
  ['#d6ecfa', '#6194ac', '#9bcffd', '#8498bb'],
  ['#e8b764', '#93ab4c', '#ffc677', '#c08155'],
  ['#efd690', '#22b77e', '#41cee3', '#3c96ad'],
  ['#563d53', '#fb7133', '#ef8b67', '#733a48'],
  ['#302d56', '#ff5588', '#372963', '#654980'],
  ['#cec5ee', '#fff5dc', '#aea1ee', '#9678b2'],
  ['#878aa4', '#c7e4f5', '#101835', '#585983'],
  ['#686589', '#9ffba8', '#614879', '#85579b'],
  ['#48406a', '#ffc256', '#170e3e', '#784d89'],
]
const solid = (p) => p && !['Straße', 'Weg', 'Brücke', 'Garten', 'Park', 'Laterne'].includes(p.name)
const hash = (x, z = 0) => {
  const a = Math.sin(x * 92.23 + z * 38.11) * 5689
  return a - Math.floor(a)
}
const key = (x, z) => point(Math.round(x), Math.round(z))
const lerp = (a, b, t) => a + (b - a) * t
const rad = Math.PI / 180
const spawn = [32, 33.75]
export function createWorld(canvas, tip, activity, visitorStyle) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' })
  renderer.setPixelRatio(1)
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(67, 1, 0.025, 80)
  const sun = new T.DirectionalLight(0xffe6bc, 2.2),
    sky = new T.HemisphereLight(0xfffaff, 0x89758f, 1.9)
  scene.add(sun, sky)
  const light = streetLight(scene)
  let evening = false,
    season = 0,
    detail = true,
    daylight = 2.1
  const geom = new T.BoxGeometry(1, 1, 1),
    mat = new T.MeshLambertMaterial({ flatShading: true }),
    lamp = new T.MeshBasicMaterial()
  const matrix = new T.Matrix4(),
    col = new T.Color(),
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  // A low-resolution stippled atlas gives each block a small, stable grain.
  const texels = new Uint8Array(16 * 16 * 4)
  for (let k = 0; k < 256; k++) {
    const tone = 222 + Math.floor(hash(k, 8) * 34)
    texels.set([tone, tone, tone, 255], k * 4)
  }
  const surface = new T.DataTexture(texels, 16, 16)
  surface.magFilter = surface.minFilter = T.NearestFilter
  surface.needsUpdate = true
  mat.map = surface
  const faded = mat.clone()
  faded.transparent = true
  faded.opacity = 0.115
  faded.depthWrite = false
  const pool = []
  function drawBoxes(index, list, material = mat) {
    if (!pool[index] || pool[index].instanceMatrix.count < list.length) {
      const old = pool[index]
      if (old) {
        scene.remove(old)
        old.dispose()
      }
      const mesh = (pool[index] = new T.InstancedMesh(geom, material, Math.max(1, list.length + 128)))
      mesh.frustumCulled = false
      scene.add(mesh)
    }
    const mesh = pool[index]
    mesh.count = list.length
    list.forEach(([x, y, z, w, h, d, c, cos, sin], i) => {
      if (cos === undefined || cos === 1) matrix.makeScale(w, h, d)
      else {
        // Y rotation multiplied by the local box scale, reusing the instancing matrix.
        matrix.set(w * cos, 0, d * sin, 0, 0, h, 0, 0, -w * sin, 0, d * cos, 0, 0, 0, 0, 1)
      }
      matrix.setPosition(x, y + h / 2, z)
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, col.set(c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  let geometry = [],
    glow = [],
    actors = [],
    blocked = new Set(),
    signature = '',
    c,
    room = -1,
    inside = '',
    x = spawn[0],
    z = spawn[1],
    angle = 25 * rad,
    elevation = 46 * rad,
    distance = 5 / Math.sin(elevation),
    firstPerson = false,
    heading = 0,
    stepPhase = 0,
    outsideAngle = angle,
    pitch = 0.025,
    last = 0,
    keys = new Set(),
    drag = null,
    route = [],
    manual = 0,
    scale = 1,
    frames = 0,
    perf = 0,
    near = -1,
    focus = null
  const wheels = []
  const floors = new Map()
  function paving(u, v, height, color) {
    box(u, 0, v, 1, height, 1, color)
    floors.set(point(u, v), height)
  }
  const floorAt = (u, v) => floors.get(key(u, v)) ?? 0
  const actionButton = document.getElementById('placeAction')
  let residents,
    hostSpot,
    district = -1,
    guest = 0,
    rideStart = -1,
    closeFriend = -1,
    autoRoute = false
  const box = (...v) => geometry.push(v),
    lit = (...v) => glow.push(v),
    move = (...v) => actors.push(v)
  const free = (k) =>
    room >= 0
      ? k % 64 >= 0 && k % 64 < 10 && Math.floor(k / 64) >= 0 && Math.floor(k / 64) < 7 && !blocked.has(k)
      : available(c, k) && !blocked.has(k)
  function fits(u, v, radius) {
    return (
      free(key(u - radius, v - radius)) &&
      free(key(u + radius, v - radius)) &&
      free(key(u - radius, v + radius)) &&
      free(key(u + radius, v + radius))
    )
  }
  function greetingSpot() {
    const spots = [
      [31.66, 32.8],
      [31, 33],
      [33, 33],
      [30, 33],
      [32, 34],
      [30, 32],
      [29, 33],
      [34, 33],
    ]
    return spots.find(([u, v]) => {
      const k = key(u, v)
      return fits(u, v, 0.27) && !Object.hasOwn(c.transport.tracks, k) && (!c.plots[k] || floors.has(k))
    })
  }
  const board = document.createElement('canvas')
  const pixel = 0.013
  board.width = 136
  board.height = 42
  const texture = new T.CanvasTexture(board)
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = T.LinearFilter
  const placard = new T.Mesh(
    new T.PlaneGeometry(board.width * pixel, board.height * pixel),
    new T.MeshBasicMaterial({ map: texture, transparent: true, side: T.DoubleSide, alphaTest: 0.1 }),
  )
  scene.add(placard)
  let reverse = false
  function paintBoard(back) {
    reverse = back
    const g = board.getContext('2d')
    g.clearRect(0, 0, board.width, board.height)
    if (!c.founding?.active) {
      // Flip only the board on its own centreline, keeping the flag on its pole.
      g.save()
      if (back) g.setTransform(-1, 0, 0, 1, 106, 0)
      signboard(g, c.design, c.townLabel || 'Schrittstadt', c.people, 53, 41)
      g.restore()
    }
    flag(g, c.design, 110, 41, 0)
    texture.needsUpdate = true
  }
  // Static boxes stay batched. Track their ranges so only the buildings between
  // the camera and the player need to move to the translucent batch.
  const scenery = []
  const sight = new T.Ray()
  const crossing = new T.Vector3()
  function recordScenery(start, lightStart, home = false) {
    if (geometry.length === start) return
    const bounds = new T.Box3()
    for (let i = start; i < geometry.length; i++) {
      const [u, b, v, w, h, d] = geometry[i]
      bounds.expandByPoint(crossing.set(u - w / 2, b, v - d / 2))
      bounds.expandByPoint(crossing.set(u + w / 2, b + h, v + d / 2))
    }
    if (bounds.max.y < 0.25) return
    if (home) {
      bounds.max.y = placard.position.y + (board.height * pixel) / 2
      bounds.min.x = placard.position.x - (board.width * pixel) / 2
      bounds.max.x = placard.position.x + (board.width * pixel) / 2
    }
    bounds.expandByScalar(0.12)
    const group = {
      bounds,
      home,
      ranges: [
        [start, geometry.length],
        [lightStart, glow.length],
      ],
      hidden: false,
    }
    scenery.push(group)
    return group
  }
  // Cull whole blocks of plots. Camera movement within the same visible set
  // needs no new static instance buffer, even while the residents are walking.
  const chunks = new Map(),
    transparent = new Set()
  const frustum = new T.Frustum()
  const lastProjection = new T.Matrix4()
  let previousView, skyStart
  function groupPlots() {
    for (const [index, list] of [geometry, glow].entries())
      for (const part of list) {
        const [u, y, v, w, h, d] = part
        const cell = Math.floor(u / 3) + 128 * Math.floor(v / 3)
        if (!chunks.has(cell)) chunks.set(cell, { bounds: new T.Box3(), lists: [[], []], visible: false })
        const chunk = chunks.get(cell)
        chunk.lists[index].push(part)
        chunk.bounds.expandByPoint(crossing.set(u - w / 2, y, v - d / 2))
        chunk.bounds.expandByPoint(crossing.set(u + w / 2, y + h, v + d / 2))
      }
  }
  function drawTown() {
    const overview = overhead()
    let changed = previousView !== overview
    previousView = overview
    if (!chunks.size) {
      // Interiors and excursions are small, unpartitioned scenes.
      if (changed) {
        drawBoxes(0, geometry)
        drawBoxes(1, glow, lamp)
      }
      return
    }
    if (!overview && changed) {
      for (const item of scenery) item.hidden = false
      transparent.clear()
      placard.material.opacity = 1
      if (pool[3]) pool[3].count = 0
    }
    eye.updateMatrixWorld()
    matrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    if (!changed && lastProjection.equals(matrix)) return
    lastProjection.copy(matrix)
    frustum.setFromProjectionMatrix(matrix)
    for (const chunk of chunks.values()) {
      const visible = frustum.intersectsBox(chunk.bounds)
      if (visible !== chunk.visible) changed = true
      chunk.visible = visible
    }
    if (overview) {
      sight.origin.set(x, 0.12, z)
      sight.direction.subVectors(eye.position, sight.origin).normalize()
      const maxDistance = eye.position.distanceToSquared(sight.origin)
      for (const item of scenery) {
        const hidden =
          sight.intersectBox(item.bounds, crossing) !== null &&
          crossing.distanceToSquared(sight.origin) < maxDistance
        if (hidden === item.hidden) continue
        item.hidden = hidden
        changed = true
        if (item.home) placard.material.opacity = hidden ? 0 : 1
        item.ranges.forEach(([start, end], index) => {
          const list = index ? glow : geometry
          for (let i = start; i < end; i++) {
            if (hidden) transparent.add(list[i])
            else transparent.delete(list[i])
          }
        })
      }
    }
    if (!changed) return
    const visible = [[], []]
    for (const chunk of chunks.values())
      if (chunk.visible) {
        chunk.lists.forEach((list, index) => {
          for (const part of list) if (!transparent.has(part)) visible[index].push(part)
        })
      }
    if (!overview) {
      // Clouds and celestial bodies were added after the ground batches.
      visible[0].push(...geometry.slice(skyStart[0]))
      visible[1].push(...glow.slice(skyStart[1]))
    }
    drawBoxes(0, visible[0])
    drawBoxes(1, visible[1], lamp)
    if (transparent.size || pool[3]) drawBoxes(3, [...transparent], faded)
  }
  function building(k, p) {
    const [u, v] = xy(k)
    const wood = '#80423a',
      dark = '#413047',
      trim = '#fff0c1'
    const planted = ['Baum', 'Park', 'Garten'].includes(p.name)
    if (p.name !== 'Laterne' && p.name !== 'See' && !['Straße', 'Weg', 'Brücke'].includes(p.name)) {
      if (!planted) light.shade(u, v, 1.1, 1.08)
      if (evening && !planted && !['Hamsterrad', 'Freizeitpark', 'Jahrmarkt', 'Bank'].includes(p.name))
        light.doorstep(u, v)
    }
    if (p.name === 'Hamsterrad' || p.name === 'Freizeitpark' || p.name === 'Jahrmarkt') {
      const hamster = p.name === 'Hamsterrad'
      const rim = hamster ? hamsterRim(c.style, tier(c.meters)) : '#f99134'
      for (const a of [-1, 1]) box(u + 0.22 * a, 0.015, v, 0.08, 0.54, 0.12, wood)
      box(u, 0.025, v, 0.77, 0.1, 0.24, wood)
      if (hamster) box(u, 0.105, v + 0.16, 0.29, 0.04, 0.2, wood)
      for (let n = 0; n < 28; n++) {
        const a = (n * Math.PI) / 14
        box(u + 0.42 * Math.cos(a), 0.52 + 0.42 * Math.sin(a), v, 0.088, 0.09, 0.13, n % 2 ? '#773942' : rim)
      }
      return { u, v, hamster }
    }
    if (['Straße', 'Weg', 'Brücke'].includes(p.name)) {
      paving(u, v, 0.022, p.name === 'Straße' ? '#777887' : '#cfa16d')
      return
    }
    if (p.name === 'See') {
      box(u, 0, v, 1, 0.03, 1, '#44aac5')
      if (detail) {
        box(u - 0.18, 0.03, v + 0.16, 0.23, 0.008, 0.035, '#91dbe3')
        box(u + 0.12, 0.03, v - 0.21, 0.17, 0.008, 0.03, '#85d5e0')
      }
      return
    }
    if (p.name === 'Laterne') {
      light.shade(u, v, 0.33, 0.35)
      box(u, 0, v, 0.14, 0.12, 0.14, dark)
      box(u, 0, v, 0.065, 1.12, 0.065, dark)
      box(u, 0.86, v, 0.23, 0.055, 0.23, dark)
      box(u, 1.17, v, 0.15, 0.065, 0.15, dark)
      box(u, 1.1, v, 0.29, 0.07, 0.29, dark)
      if (evening) {
        lit(u, 0.91, v, 0.19, 0.19, 0.19, '#fff0a1')
        light.lamp(u, v, c.preferences.quality)
      } else box(u, 0.91, v, 0.19, 0.19, 0.19, '#ffedb5')
      return
    }
    if (planted) {
      const color = biomes[c.region][1]
      if (p.name === 'Baum') tree(u, v, 0.88, color)
      else {
        tree(u - 0.14, v - 0.07, 0.62, color)
        fence(box, u, v - 0.42)
        verge(box, u + 0.24, v + 0.2, p.name === 'Park' ? 0 : 2, detail)
        verge(box, u - 0.21, v + 0.32, 1, detail)
      }
      return
    }
    if (streetBuilding(box, lit, u, v, p, evening, detail)) return
    const home = p.name === 'Zuhause' ? c.design : null
    if (home) {
      const roof = 0.9 + (p.level - 1) * 0.25
      placard.visible = true
      placard.position.set(u, roof + 0.77, v + 0.15)
      paintBoard(z < placard.position.z)
      // A rail supports the sign and mast across the sloping roof.
      if (!c.founding?.active) box(u, roof + 0.46, v + 0.15, 1.34, 0.055, 0.055, wood)
      for (const post of c.founding?.active ? [42 * pixel] : [-0.36, 0.36])
        box(u + post, roof, v + 0.15, 0.046, 0.52, 0.05, wood)
      gardenModel(box, u, v, home.Garten)
    }
    const cabin = p.name === 'Hütte'
    const height = (cabin ? 0.47 : 0.65) + p.level * 0.25
    const color = cabin ? '#a36742' : '#f1c497'
    const tiles = cabin ? ['#653d39', '#7b4a3c'] : ['#b84235', '#d15438']
    const pane = evening ? lit : box
    const glass = evening ? '#ffca69' : '#91cbd6'
    box(u, 0.01, v, 0.86, 0.12, 0.87, dark)
    box(u, 0.12, v, 0.82, height - 0.12, 0.82, home ? paints.Fassade[home.Fassade] : color)
    for (let j = 0; j < 4; j++)
      box(u + (j % 2 ? -0.4 : 0.4), 0.09, v + (j < 2 ? -0.4 : 0.4), 0.055, height, 0.055, wood)
    for (let j = 0; j < 4; j++) {
      const side = j % 2 ? 1 : -1
      for (let n = 0; n < height - 0.33; n += 0.55) {
        const y = 0.32 + n
        if (j < 2) {
          box(u + 0.245 * side, y, v + 0.415, 0.18, 0.23, 0.03, dark)
          pane(u + 0.245 * side, y + 0.025, v + 0.434, 0.128, 0.16, 0.01, glass)
        } else {
          box(u + 0.42 * side, y, v, 0.034, 0.23, 0.18, dark)
          pane(u + 0.44 * side, y + 0.025, v, 0.01, 0.16, 0.13, glass)
        }
      }
    }
    box(u, 0.09, v + 0.428, 0.19, 0.41, 0.035, home ? paints.Tür[home.Tür] : wood)
    lit(u + 0.055, 0.27, v + 0.452, 0.03, 0.03, 0.02, '#ffd265')
    for (let j = 0; j < 4; j++) {
      box(
        u + (j % 2 ? -0.297 : 0.297),
        0.18 + Math.floor(j / 2) * 0.103,
        v + 0.419,
        0.14,
        0.026,
        0.014,
        '#b67b54',
      )
    }
    for (const a of [-1, 1]) {
      box(u + 0.245 * a, 0.39, v + 0.446, 0.14, 0.014, 0.025, wood)
      box(u + 0.245 * a, 0.335, v + 0.446, 0.013, 0.17, 0.025, wood)
      box(u + 0.245 * a, 0.264, v + 0.458, 0.22, 0.059, 0.095, wood)
      for (let j = -1; j < 2; j++)
        box(u + 0.245 * a + j * 0.06, 0.317, v + 0.482, 0.047, 0.05, 0.05, j ? '#ee6574' : '#7baf58')
    }
    box(u, 0.52, v + 0.46, 0.27, 0.043, 0.15, wood)
    box(u, 0.047, v + 0.48, 0.31, 0.06, 0.15, '#997459')
    box(u, height, v, 0.99, 0.065, 0.98, trim)
    for (let j = 0; j < 5; j++)
      box(
        u,
        height + 0.06 + j * 0.075,
        v,
        1 - j * 0.16,
        0.079,
        1.02,
        home ? paints.Dach[home.Dach] : tiles[j % 2],
      )
    box(u - 0.27, height + 0.2, v - 0.24, 0.12, 0.34, 0.14, wood)
  }
  function tree(u, v, s, color) {
    const kind = Math.floor(hash(u + 9, v + 6) * 3)
    treeModel(box, u, v, s, color, kind, season, detail)
    light.shade(u, v, 0.91 * s, 0.9 * s)
  }
  function landmark(u, v, i, green) {
    if (i < 3) {
      tree(u, v, 1 + hash(u, v), green)
      return
    }
    if (i === 3) {
      box(u, 0, v, 0.25, 1.3, 0.25, green)
      box(u, 0.5, v, 0.9, 0.16, 0.18, green)
      box(u - 0.35, 0.55, v, 0.18, 0.42, 0.18, green)
      return
    }
    if (i === 4) {
      box(u, 0, v, 0.17, 1.6, 0.17, '#905539')
      box(u, 1.43, v, 1.8, 0.22, 0.46, green)
      box(u, 1.57, v, 0.45, 0.18, 1.8, green)
      return
    }
    if (i === 5) {
      for (let n = 0; n < 6; n++) box(u, n * 0.32, v, 2.2 - n * 0.31, 0.33, 2.2 - n * 0.31, '#412f48')
      lit(u, 1.9, v, 0.65, 0.1, 0.65, green)
      return
    }
    if (i === 6) {
      const height = 1.6 + hash(u, v) * 4
      box(u, 0, v, 0.86, height, 0.86, '#29214b')
      for (let j = 1; j < height; j += 0.36) lit(u, j, v, 0.89, 0.06, 0.89, j % 1 > 0.5 ? green : '#6dffff')
      return
    }
    if (i === 7) {
      box(u, 0.9, v, 2, 0.25, 1.2, green)
      box(u, 1.1, v, 0.7, 0.5, 0.75, green)
      box(u, 1.35, v, 0.08, 1, 0.08, '#7c5277')
      box(u + 0.26, 2, v, 0.5, 0.25, 0.07, '#ff6381')
      return
    }
    if (i === 8) {
      for (let j = 0; j < 5; j++)
        box(u, 0.18 * j, v, 1.45 - j * 0.21, 0.19, 1.45 - j * 0.21, j === 2 ? '#365980' : green)
      return
    }
    if (i === 9) {
      box(u, 0, v, 0.26, 1.2, 0.26, '#d7c5ff')
      box(u, 1, v, 1.4, 0.28, 1.4, '#c953b3')
      lit(u, 1.28, v, 0.88, 0.17, 0.88, green)
      return
    }
    for (let j = 0; j < 20; j++)
      lit(u + Math.cos(j * 0.314) * 1.1, 1.5 + Math.sin(j * 0.314) * 1.1, v, 0.32, 0.32, 0.32, green)
    box(u, 0, v, 0.18, 1.55, 0.18, '#874b73')
  }
  function rebuild(s) {
    light.clear()
    geometry = []
    glow = []
    blocked.clear()
    placard.visible = false
    wheels.length = 0
    floors.clear()
    scenery.length = 0
    previousView = undefined
    chunks.clear()
    transparent.clear()
    if (pool[3]) pool[3].count = 0
    placard.material.opacity = 1
    const i = c.region,
      [base, green, air, stone] = biomes[i],
      winter = s.climate.season === 4 && i < 3
    detail = c.preferences.quality > 0
    season = i < 3 ? s.climate.season : 0
    const night = s.climate.phase >= 5 || i >= 6,
      skyColor =
        room >= 0 ? '#52394e' : night && i < 6 ? '#372f62' : s.climate.phase === 1 && i < 6 ? '#f7ac8e' : air
    scene.background = new T.Color(district === 0 || district === 3 ? '#8ddbee' : skyColor)
    scene.fog = new T.Fog(
      skyColor,
      room >= 0 ? 8 : c.preferences.range * 0.31,
      room >= 0 ? 16 : c.preferences.range,
    )
    evening = room < 0 && (night || s.climate.phase === 1 || s.climate.phase === 4)
    sky.color.set(evening ? (night ? '#afc2ff' : '#ffd7bc') : '#fffaff')
    sky.groundColor.set(evening ? '#765385' : '#89758f')
    sky.intensity = room >= 0 ? 2.3 : night ? 1.22 : evening ? 1.82 : 2.05
    sun.color.set(evening ? (night ? '#b9ccff' : '#ffb469') : '#ffe6bc')
    daylight = night ? 0.86 : evening ? 1.67 : 2.1
    sun.intensity = daylight
    sun.position.set(-6, evening ? 6 : 10, 5)
    if (district >= 0) buildDistrict(c, district, guest, box, lit, blocked)
    else if (room >= 0) {
      box(4.5, -0.13, 3, 10, 0.13, 7, '#ad7050')
      for (let j = 0; j < 7; j++) box(4.5, 0, j + 0.48, 10, 0.012, 0.025, '#814c40')
      for (const k of [-0.51, 9.51]) box(k, 0, 3, 0.1, 2.6, 7, shades[room % 6])
      for (const k of [-0.51, 6.51]) box(4.5, 0, k, 10, 2.6, 0.1, shades[room % 6])
      for (let j = 1; j < 10; j += 3) {
        box(j, 0.7, -0.43, 1.55, 1.24, 0.08, '#fff5b4')
        lit(j, 0.8, -0.38, 1.3, 1, 0.04, '#86ddff')
      }
      if (inside) {
        const index = items[inside]?.category ?? 5
        for (let j = 1; j <= 8; j++) {
          box(j, 0.01, 1, 0.98, 0.85, 0.85, '#88523f')
          box(j, 0.86, 1, 1, 0.065, 0.91, '#ffdb98')
          box(j, 0.93, 1, 0.38, 0.12 + hash(j, index) * 0.44, 0.38, shades[(index + j) % 6])
          blocked.add(point(j, 1))
        }
        for (const u of [1, 7])
          for (let v = 3; v < 6; v++) {
            box(u, 0.03, v, 0.98, 0.58, 0.68, shades[index % 6])
            box(u, 0.62, v, 0.81, 0.04, 0.57, '#ffebc5')
            blocked.add(point(u, v))
          }
      }
      for (const [k, item] of Object.entries(inside ? {} : c.interiors.rooms[room])) {
        const u = k % 10,
          v = Math.floor(k / 10),
          n = Math.floor(item.id / 2),
          wide = item.rot % 2 === 0
        if (n === 7) {
          floors.set(point(u, v), 0.022)
          box(u, 0.009, v, 0.92, 0.013, 0.88, shades[item.color])
          continue
        }
        blocked.add(point(u, v))
        const fabric = shades[item.color],
          wood = item.id % 2 ? '#633c47' : '#976046'
        const part = (x, h, z, w, height, d, color) => {
          const a = (item.rot * Math.PI) / 2
          box(
            u + x * Math.cos(a) - z * Math.sin(a),
            h,
            v + x * Math.sin(a) + z * Math.cos(a),
            wide ? w : d,
            height,
            wide ? d : w,
            color,
          )
        }
        part(0, 0.01, 0, 0.81, 0.12, 0.76, wood)
        if ([0, 1, 2, 39, 46].includes(n)) {
          part(0, 0.13, 0, 0.83, 0.26, 0.78, fabric)
          part(0, 0.38, -0.3, 0.83, 0.35, 0.17, fabric)
          for (const a of [-1, 1]) {
            part(0.18 * a, 0.39, -0.13, 0.29, 0.12, 0.16, '#ffe9c9')
            if (n !== 2) part(0.36 * a, 0.33, 0, 0.14, 0.21, 0.76, fabric)
          }
        } else if (n === 9 || n === 13) {
          part(0, 0.14, 0, 0.86, 0.61, 0.41, wood)
          part(0, 0.19, 0.207, 0.76, 0.49, 0.02, n === 9 ? '#252d50' : '#55b6cf')
          for (let l = 0; l < 3; l++)
            part(0.15 * l - 0.24, 0.28 + l * 0.105, 0.23, 0.11, 0.056, 0.02, shades[(item.color + l) % 6])
        } else if ([8, 14, 24, 25, 26, 44].includes(n)) {
          part(0, 0.12, 0, 0.42, 0.3, 0.42, fabric)
          part(0, 0.42, 0, 0.13, 0.56, 0.13, wood)
          part(0, 0.87, 0, 0.63, 0.36, 0.63, n === 8 ? '#ffd874' : '#63a34d')
        } else {
          part(0, 0.12, 0, 0.76, 0.59, 0.65, fabric)
          part(0, 0.71, 0, 0.85, 0.065, 0.72, wood)
          for (let q = 0; q < 1 + (n % 3); q++) {
            part(0, 0.2 + q * 0.17, 0.33, 0.68, 0.11, 0.022, wood)
            part(0, 0.24 + q * 0.17, 0.36, 0.09, 0.04, 0.06, '#ffdd9e')
          }
        }
      }
      box(4.5, 0, 6.42, 1.1, 1.85, 0.13, '#70443c')
    } else {
      const land = size(c),
        ground = winter ? '#d7e3e8' : base
      box(31.5, -0.18, 31.5, 130, 0.18, 130, ground)
      for (let j = 0; j < 80; j++) {
        const a = (j * 6.28) / 80,
          r = land / 2 + 5 + hash(j) * 7
        const u = 32 + Math.round(Math.cos(a) * r),
          v = 32 + Math.round(Math.sin(a) * r)
        if (available(c, point(u, v)) && u >= 0 && u < 64) continue
        const start = geometry.length
        const height = 3 + Math.floor(hash(j, 4) * 10)
        for (let q = 0; q < height; q++)
          box(
            u,
            q,
            v,
            Math.max(1, 8 - q * 0.65),
            1,
            Math.max(1, 8 - q * 0.65),
            q > height - 3 && i !== 3 ? '#e7e6ff' : stone,
          )
        recordScenery(start, glow.length)
      }
      for (let u = 32 - land / 2; u < 32 + land / 2; u++)
        for (let v = 32 - land / 2; v < 32 + land / 2; v++) {
          const k = point(u, v),
            rnd = hash(u, v)
          if (c.plots[k]) {
            const start = geometry.length,
              lights = glow.length
            const wheel = building(k, c.plots[k])
            const group = recordScenery(start, lights, c.plots[k].name === 'Zuhause')
            if (wheel) wheels.push({ ...wheel, group })
            if (solid(c.plots[k])) blocked.add(k)
            continue
          }
          if (k in c.transport.tracks) {
            const start = geometry.length
            const kind = c.transport.tracks[k]
            if (kind === 7 || kind === 8 || kind === 4) box(u, 0, v, 1, 0.03, 1, '#318bba')
            if (kind === 8) {
              box(u - 0.32, 0.04, v, 0.35, 0.08, 1, '#cd8957')
              box(u - 0.34, 0.1, v, 0.06, 0.85, 0.06, '#ffecba')
              box(u - 0.22, 0.79, v, 0.25, 0.16, 0.05, '#e13445')
            }
            if (kind === 9) {
              box(u, 0, v, 0.5, 0.18, 0.5, '#534267')
              box(u, 0.18, v, 0.13, 1.9, 0.13, '#fff1bf')
              box(u, 2, v, 0.5, 0.22, 0.5, '#ef6f52')
            }
            if (kind >= 7) {
              recordScenery(start, glow.length)
              continue
            }
            const blend = adjacent(k).some((n) => Math.abs(k - n) === 1 && c.transport.tracks[n] <= 6)
            box(u, 0, v, blend ? 1 : 0.4, 0.035, blend ? 0.4 : 1, '#614448')
            for (let j of [-0.12, 0.12])
              box(
                u + (blend ? 0 : j),
                0.035,
                v + (blend ? j : 0),
                blend ? 1 : 0.045,
                0.02,
                blend ? 0.045 : 1,
                '#b5b4bc',
              )
            if (kind >= 5) {
              box(u, 0.61, v, 0.95, 0.1, 0.77, '#c64c44')
              recordScenery(start, glow.length)
            }
            continue
          }
          if (u === 32 || v === 33 || v === 29 || u === 27 || u === 36) {
            paving(u, v, 0.015, i >= 8 ? '#766488' : '#d7ab72')
            box(u + 0.15, 0.018, v - 0.25, 0.25, 0.01, 0.12, '#b8936b')
            continue
          }
          if ((u - 37) ** 2 + (v - 27) ** 2 < 6) {
            box(u, 0.006, v, 1, 0.02, 1, i === 5 ? '#f47339' : '#45abcd')
            blocked.add(k)
            continue
          }
          if (rnd < 0.1 && Math.abs(u - 32) + Math.abs(v - 31) > 3) {
            const start = geometry.length,
              lights = glow.length
            landmark(u, v, i, winter ? '#b0d7d4' : s.climate.season === 3 && i < 2 ? '#dc852e' : green)
            recordScenery(start, lights)
            blocked.add(k)
          } else if (rnd < 0.32) {
            verge(box, u, v, k % 5, detail && i < 6)
            if (k % 5 === 0) light.shade(u, v, 0.52, 0.36)
          } else if (rnd < 0.49) box(u, 0, v, 0.42, 0.009, 0.08, '#ffffff33'.slice(0, 7))
        }
      for (let j = 0; j < 24; j++) {
        const a = j * 2.39,
          r = (land / 2 + 2) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
        const start = geometry.length,
          lights = glow.length
        landmark(31 + Math.sin(a) * r, 32 + Math.cos(a) * r, i, green)
        recordScenery(start, lights)
      }
      for (let u = 24; u < 40; u++)
        for (let v = 24; v < 40; v++) {
          if (blocked.has(point(u, v))) continue
          for (let j = 0; j < 4; j++) {
            const q = hash(u * 7 + j, v)
            box(
              u + q * 0.85 - 0.4,
              0.019,
              v + hash(j + v, u) * 0.82 - 0.4,
              0.035 + q * 0.09,
              0.003,
              0.035,
              q > 0.6 ? '#fff5cd' : '#917861',
            )
          }
        }
      if (c.museum.marathon) {
        box(30, 0, 33, 0.52, 0.7, 0.55, '#656783')
        box(30, 0.7, 33, 0.29, 0.8, 0.33, '#bdbacf')
      }
      // Sky details belong behind the horizon, never between the overhead camera and ground.
      groupPlots()
      skyStart = [geometry.length, glow.length]
      for (let j = 0; j < 90; j++)
        if (night)
          lit(
            31 + hash(j, 3) * 40 - 20,
            5 + hash(j, 8) * 14,
            32 + hash(j, 7) * 40 - 20,
            0.055,
            0.055,
            0.055,
            '#ffe9ae',
          )
      lit(32, 6, 16, 2, 2, 2, night ? '#fffbd4' : '#ffdc7f')
      for (let j = 0; j < 16 && !night; j++)
        box(hash(j) * 40 + 10, 5 + hash(j, 2) * 4, hash(j, 3) * 42 + 8, 4, 0.46, 1.3, '#ffffff')
    }
    // The usual spot may have been built over in a visiting town.
    hostSpot = !activity && room < 0 ? greetingSpot() : null
    residents = room < 0 ? streetLife(streetRoutes(c, floors, free), c.people, !activity) : null
    light.bake()
    if (!free(key(x, z))) {
      // A town can have a building on the usual spawn tile.
      let nearest = Infinity,
        spot
      for (let k = 0; k < 4096; k++) {
        const dist = ((k % 64) - x) ** 2 + (Math.floor(k / 64) - z) ** 2
        if (dist < nearest && free(k)) {
          spot = k
          nearest = dist
        }
      }
      if (spot !== undefined) [x, z] = xy(spot)
    }
    route = []
  }
  const overhead = () => room < 0 && !firstPerson
  function zoom(factor) {
    if (!overhead()) return
    distance = T.MathUtils.clamp(distance / factor, 3.8, 11)
  }
  function positionCamera() {
    const overview = overhead()
    const fov = overview ? 43 : 67
    if (eye.fov !== fov) {
      eye.fov = fov
      eye.updateProjectionMatrix()
    }
    if (overview) {
      // Frame the player below centre to show more of the street ahead.
      const offset = distance * (Math.cos(elevation) - 0.235)
      eye.position.set(
        x + Math.sin(angle) * offset,
        0.3 + Math.sin(elevation) * distance,
        z + Math.cos(angle) * offset,
      )
      eye.rotation.set(-elevation, angle, 0, 'YXZ')
    } else {
      eye.position.set(x, room >= 0 ? 1.16 : 0.62, z)
      eye.rotation.set(pitch, angle, 0, 'YXZ')
    }
  }
  function go(k, automatic = false) {
    if (!automatic) manual = 0
    autoRoute = automatic
    if (!free(k)) k = adjacent(k).find(free)
    if (k === undefined) return
    route = path(key(x, z), k, free).slice(1)
  }
  function enter(n, label = '') {
    if (room < 0) outsideAngle = angle
    drag = null
    district = -1
    rideStart = -1
    closeFriend = -1
    keys.clear()
    manual = 0
    room = n
    inside = label
    signature = ''
    if (n < 0) {
      ;[x, z] = focus || spawn
      focus = null
    } else {
      focus ??= [x, z]
      x = 4
      z = 5
    }
    angle = n < 0 ? outsideAngle : 0
    pitch = -0.055
  }
  function visit(i, who) {
    enter(0, destinations[i])
    district = i
    guest = who
    x = i === 3 ? 4.5 : 4
    z = 5.8
    pitch = i === 3 ? 0.19 : i === 0 ? -0.23 : -0.12
    manual = performance.now() + 2400
  }
  function action() {
    if (room >= 0) enter(-1)
    else if (near >= 0) {
      const name = c.plots[near].name
      if (name === 'Zuhause') enter(0)
      else if (['Freizeitpark', 'Jahrmarkt'].includes(name)) visit(3, 0)
      else if (['Café', 'Bäckerei'].includes(name)) visit(2, 0)
      else if (name === 'Kiosk') visit(1, 0)
      else enter(items[name]?.category ?? 5, name)
    }
  }
  canvas.onwheel = (e) => {
    if (!overhead() || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1)
    zoom(Math.exp(-T.MathUtils.clamp(delta, -220, 220) * 0.0016))
  }
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
    angle -= dx * 0.006
    if (overhead()) elevation = T.MathUtils.clamp(elevation + dy * 0.004, 32 * rad, 69 * rad)
    else pitch = T.MathUtils.clamp(pitch - dy * 0.006, -1.3, 1)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true }
    if (!overhead()) manual = performance.now() + 2400
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    if (!drag.moved) {
      const b = canvas.getBoundingClientRect(),
        pos = new T.Vector3()
      ray.setFromCamera(
        new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
        eye,
      )
      if (
        ray.ray.intersectPlane(plane, pos) &&
        pos.x >= -0.5 &&
        pos.x < 63.5 &&
        pos.z >= -0.5 &&
        pos.z < 63.5
      )
        go(key(pos.x, pos.z))
    }
    drag = null
  }
  function switchView() {
    if (room >= 0) return
    firstPerson = !firstPerson
    // A first-person camera can stand closer to a wall than the walker fits.
    if (!firstPerson && c && !fits(x, z, 0.16)) {
      x = Math.round(x) + T.MathUtils.clamp(x - Math.round(x), -0.33, 0.33)
      z = Math.round(z) + T.MathUtils.clamp(z - Math.round(z), -0.33, 0.33)
    }
    drag = null
  }
  function keyEvent(e, down) {
    const k = e.key.toLowerCase()
    if (k === 'v' && down && !e.repeat) return switchView()
    if (k === 'e' && down) action()
    if (!inside && room >= 0 && down && ['[', ']', 'q'].includes(k)) {
      let n = (room + (k === '[' ? 8 : 1)) % 9
      if (n === 4 && c.meters < 1000) n = k === '[' ? 3 : 5
      enter(n)
    }
    if (down) keys.add(k)
    else keys.delete(k)
  }
  function draw(t, s) {
    c = s.city
    const dt = Math.max(0, Math.min(0.08, t - last))
    last = t
    const rank = tier(c.meters)
    const sig = [
      room,
      c.revision,
      c.people,
      c.townLabel,
      c.region,
      c.lastGoal,
      c.design.Garten,
      hamsterRim(c.style, rank),
      c.land,
      s.climate.phase,
      s.climate.season,
      s.climate.weather,
      c.preferences.quality,
      c.preferences.range,
      s.demo,
    ].join('/')
    if (signature !== sig) {
      signature = sig
      rebuild(s)
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const limit = [380, 540, 760, 1080][c.preferences.quality]
    if (dt > 0) {
      perf += dt
      frames++
      if (frames >= 60) {
        scale = Math.max(0.55, Math.min(1, scale * (perf > 3.5 ? 0.85 : perf < 2.4 ? 1.05 : 1)))
        perf = frames = 0
      }
    }
    const pixels = Math.round(Math.min(w, limit) * scale)
    if (w > 0 && h > 0 && (canvas.width !== pixels || Math.abs(eye.aspect - w / h) > 0.001)) {
      renderer.setSize(pixels, Math.round((pixels * h) / w), false)
      eye.aspect = w / h
      eye.updateProjectionMatrix()
    }
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b))
    const f = axis('w', 's'),
      side = axis('d', 'a')
    const previousX = x,
      previousZ = z
    const turning = axis('arrowleft', 'arrowright')
    angle += turning * dt * 2
    if (f || side || (!overhead() && turning)) {
      route = []
      manual = performance.now() + 3000
      const nx = x + (side * Math.cos(angle) - f * Math.sin(angle)) * dt * 2,
        nz = z - (side * Math.sin(angle) + f * Math.cos(angle)) * dt * 2
      if (overhead() ? fits(nx, z, 0.16) : free(key(nx, z))) x = nx
      if (overhead() ? fits(x, nz, 0.16) : free(key(x, nz))) z = nz
    } else if (performance.now() > manual) {
      if (!route.length && s.speed && c.preferences.auto && rideStart < 0) {
        const dest =
          room < 0
            ? [
                [32, 29],
                [27, 29],
                [27, 33],
                [36, 33],
                [36, 29],
                [32, 33],
              ]
            : [
                [1, 1],
                [8, 1],
                [8, 5],
                [1, 5],
              ]
        const target = dest[Math.floor(t / 6) % dest.length]
        go(point(...target), true)
      }
      if (route.length && (!autoRoute || s.speed)) {
        const [u, v] = xy(route[0]),
          dx = u - x,
          dz = v - z,
          dist = Math.hypot(dx, dz),
          step = dt * (s.speed ? s.speed * 0.46 : 1.9)
        if (dist <= step) {
          x = u
          z = v
          route.shift()
        } else if (dist > 0) {
          x += (dx * step) / dist
          z += (dz * step) / dist
          if (!overhead()) {
            const dir = Math.atan2(-dx, -dz) - angle
            angle += Math.atan2(Math.sin(dir), Math.cos(dir)) * Math.min(1, dt * 4)
          }
        }
      }
    }
    near = -1
    if (room < 0) {
      let nearest = 2.05
      const exterior = ['Baum', 'See', 'Bank', 'Dorfplatz', 'Marathon-Denkmal', 'Monument', 'Hamsterrad']
      for (let u = Math.max(0, Math.round(x) - 2); u <= Math.min(63, Math.round(x) + 2); u++)
        for (let v = Math.round(z) - 2; v <= Math.round(z) + 2; v++) {
          const k = point(u, v),
            plot = c.plots[k],
            distance = Math.hypot(u - x, v - z)
          if (distance < nearest && solid(plot) && !exterior.includes(plot.name)) {
            near = k
            nearest = distance
          }
        }
    }
    const controls = firstPerson ? 'WASD · Ziehen · V Übersicht' : 'WASD · Ziehen · Mausrad · V Ego'
    tip.textContent =
      room >= 0
        ? inside
          ? inside + ' · E zurück'
          : rooms[room] + ' · Q Raum wechseln · E zurück'
        : near >= 0
          ? 'E · ' + c.plots[near].name + ' betreten'
          : controls
    if (!activity) tip.textContent = (near >= 0 ? c.plots[near].name + ' · ' : '') + controls
    tip.onclick = activity ? (room < 0 && near < 0 ? switchView : action) : null
    positionCamera()
    drawTown()
    actors = []
    const travelled = Math.hypot(x - previousX, z - previousZ)
    if (travelled > 0) {
      heading = Math.atan2(x - previousX, z - previousZ)
      stepPhase += travelled * 7
    }
    if (overhead()) {
      const ground = floorAt(x, z)
      // A small gold marker separates the controlled figure from passing residents.
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        move(x + Math.cos(a) * 0.235, ground + 0.006, z + Math.sin(a) * 0.235, 0.065, 0.009, 0.065, '#ffe57b')
      }
      light.foot(x, z)
      playerModel(move, x, ground, z, visitorStyle ?? c.style, heading, travelled ? Math.sin(stepPhase) : 0)
    }
    closeFriend = -1
    if (district === 4) tip.textContent = pname(c, guest) + ' · E zurück'
    if (district === 3) {
      ferris(move, t)
      if (rideStart >= 0) {
        const a = (t - rideStart) * 0.68
        if (a >= Math.PI * 2) rideStart = -1
        else {
          eye.position.set(4.5 + Math.sin(a) * 1.76, 2.6 - Math.cos(a) * 1.76, 1.5)
          eye.rotation.set(-0.35, Math.PI, 0, 'YXZ')
        }
      }
    }
    if (room < 0) {
      for (const { u, v, hamster, group } of wheels) {
        if (group.hidden) continue
        for (let j = 0; j < 8; j++)
          for (let k = 1; k <= 5; k++) {
            const a = (j * Math.PI) / 4 + c.meters * 0.24
            move(
              u + Math.cos(a) * k * 0.076,
              0.53 + Math.sin(a) * k * 0.076,
              v,
              0.047,
              0.047,
              0.05,
              '#fbd384',
            )
          }
        move(u, 0.48, v, 0.16, 0.13, 0.2, '#803744')
        if (hamster) {
          hamsterModel(move, u, 0.145, v + 0.18, c.style, rank, s.speed ? Math.sin(t * 10) : 0, 0, 0.8)
          continue
        }
        move(u, 0.15, v + 0.1, 0.24, 0.14, 0.21, '#ea8f47')
        move(u + 0.08, 0.23, v + 0.1, 0.145, 0.14, 0.18, '#ffb560')
        move(u + 0.112, 0.3, v + 0.2, 0.023, 0.032, 0.02, '#291934')
        move(u + 0.05, 0.35, v + 0.13, 0.04, 0.05, 0.06, '#bf6231')
      }
      if (hostSpot && Math.hypot(hostSpot[0] - x, hostSpot[1] - z) >= 0.5) {
        light.foot(...hostSpot)
        hostModel(move, hostSpot[0], floorAt(...hostSpot), hostSpot[1], c.style, t)
      }
      const walking = residents(
        dt,
        (j) => c.life.trip?.team.includes(j) || c.frontier.sea.trip?.crew.includes(j),
        free,
        hostSpot && { x: hostSpot[0], z: hostSpot[1] },
        { x, z },
      )
      let nearestFriend = 2.2
      for (const pose of walking) {
        const { id } = pose
        const distance = Math.hypot(pose.x - x, pose.z - z)
        if (distance < nearestFriend) {
          closeFriend = id
          nearestFriend = distance
        }
        if (distance < (overhead() ? 0.27 : 0.88)) continue
        light.foot(pose.x, pose.z)
        residentModel(move, pose, floorAt(pose.x, pose.z), shades[id % 6], shades[(id + 1) % 6], t)
      }
      c.transport.lines.forEach((l, i) => {
        if (l.type >= 4) {
          const [u, v] = trainAt(l, t + i * 5)
          if (l.type === 5) {
            const h = 3.3 + Math.sin(t * 2) * 0.08
            move(u, h, v, 1.4, 0.51, 0.58, '#fb8580')
            move(u, h - 0.09, v, 0.95, 0.68, 0.65, '#ffd680')
            move(u, h - 0.34, v, 0.43, 0.24, 0.31, '#894658')
          } else {
            move(u, 0.05, v, 0.79, 0.17, 0.46, '#783e46')
            move(u, 0.22, v, 0.41, 0.19, 0.33, '#fff3cb')
            move(u, 0.41, v, 0.48, 0.06, 0.36, '#f37654')
          }
          return
        }
        for (let j = 0; j < 3; j++) {
          const [u, v] = trainAt(l, t + i * 5, -j * 0.76)
          move(u, 0.07, v, 0.54, 0.31, 0.38, shades[l.type])
          move(u, 0.38, v, 0.4, 0.1, 0.3, '#ffeba2')
        }
      })
      if ([2, 3, 4].includes(s.climate.weather))
        for (let j = 0; j < 190; j++) {
          const snow = s.climate.weather === 4
          move(
            x + hash(j) * 12 - 6,
            6 - ((t * (snow ? 0.7 : 5) + j * 0.17) % 6),
            z + hash(j, 1) * 12 - 6,
            0.025,
            snow ? 0.03 : 0.25,
            0.025,
            snow ? '#ffffff' : '#abd3ec',
          )
        }
      if (s.climate.weather === 3 && t % 13 < 0.14) sun.intensity = 4
      else sun.intensity = daylight
      // Fog distances start at the walker, not at the elevated camera.
      const offset = overhead() ? Math.hypot(eye.position.x - x, eye.position.y - 0.3, eye.position.z - z) : 0
      const foggy = s.climate.weather === 5
      scene.fog.near = offset + (foggy ? 1.5 : c.preferences.range * 0.31)
      scene.fog.far = offset + (foggy ? 9 : c.preferences.range)
    }
    const atHome = room === 0 && district < 0 && !inside
    if (activity && (atHome || district >= 0 || closeFriend >= 0)) {
      actionButton.hidden = false
      const title = atHome
        ? 'In den Garten'
        : district < 0
          ? pname(c, closeFriend) + ' besuchen'
          : [
              'Garten gestalten',
              'Einkaufen',
              'Menü servieren · 2 Nahrung',
              rideStart < 0 ? 'Einsteigen' : 'Aussteigen',
              'Tee mit ' + pname(c, guest),
            ][district]
      if (actionButton.textContent !== title) actionButton.textContent = title
      actionButton.onclick = () => {
        if (atHome) return visit(0, 0)
        if (district < 0) {
          if (closeFriend >= 0) visit(4, closeFriend)
          return
        }
        if (district === 3 && rideStart >= 0) {
          rideStart = -1
          return
        }
        if (activity(district, guest) && district === 3) rideStart = last
      }
    }
    if (rideStart < 0) {
      const lead = overhead() ? 0.06 : 1.21
      const u = x - 0.48 * Math.cos(angle) - lead * Math.sin(angle),
        v = z + 0.48 * Math.sin(angle) - lead * Math.cos(angle)
      const clear = fits(u, v, 0.18) && (!hostSpot || Math.hypot(u - hostSpot[0], v - hostSpot[1]) > 0.43)
      if (clear && room < 0) light.foot(u, v, 0.43)
      if (clear && (c.pets.buddy < 0 || !activity)) {
        const stride = travelled ? Math.sin(stepPhase) : 0
        hamsterModel(move, u, floorAt(u, v), v, c.style, rank, stride, overhead() ? heading : angle + 0.18)
      } else if (clear) {
        const fur = shades[c.pets.buddy % 6]
        const b = 0.06 + (s.speed ? 0.022 * Math.sin(t * 8) : 0)
        move(u, b, v, 0.194, 0.15, 0.235, fur)
        move(u, b + 0.12, v, 0.226, 0.137, 0.2, fur)
        move(u, b + 0.14, v + 0.098, 0.176, 0.065, 0.037, '#fff0c1')
        move(u, b + 0.19, v + 0.119, 0.027, 0.02, 0.02, '#70364b')
        for (const a of [-1, 1]) {
          move(u + a * 0.074, b + 0.24, v, 0.05, 0.06, 0.06, fur)
          move(u + a * 0.062, b + 0.21, v + 0.104, 0.023, 0.036, 0.012, '#221b2e')
          move(u + a * 0.05, b - 0.028, v, 0.055, 0.05, 0.07, '#b15632')
        }
      }
    }
    light.draw(eye)
    drawBoxes(2, actors)
    if (placard.visible && reverse !== eye.position.z < placard.position.z)
      paintBoard(eye.position.z < placard.position.z)
    renderer.render(scene, eye)
  }
  return {
    draw,
    zoom,
    overhead,
    visit,
    enter,
    keyEvent,
    reset() {
      keys.clear()
      route = []
      drag = null
      last = 0
      signature = ''
    },
    dispose() {
      canvas.onwheel =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
          null
      for (const mesh of pool) mesh.dispose()
      placard.geometry.dispose()
      placard.material.dispose()
      texture.dispose()
      geom.dispose()
      surface.dispose()
      mat.dispose()
      lamp.dispose()
      light.dispose()
      faded.dispose()
      renderer.dispose()
    },
  }
}
