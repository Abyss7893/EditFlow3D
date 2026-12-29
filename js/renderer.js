import { WebGLRenderer, OrthographicCamera, Scene, PMREMGenerator, DirectionalLight,
  HemisphereLight, GLTFLoader, RoomEnvironment, MeshoptDecoder, DoubleSide } from '../vendor/scene.js'

function dispose(root) {
  if (!root) return
  root.traverse(node => {
    if (!node.isMesh) return
    node.geometry.dispose()
    for (const map of new Set(Object.values(node.material).filter(val => val?.isTexture))) {
      map.dispose()
      map.image?.close?.()
    }
    node.material.dispose()
  })
}

export function createRenderer(canvas) {
  const renderer = new WebGLRenderer({ canvas, alpha:true, preserveDrawingBuffer:true, antialias:true, powerPreference:'low-power' })
  renderer.autoClear = false
  const stage = new Scene()
  const room = new RoomEnvironment()
  const generator = new PMREMGenerator(renderer)
  const lightMap = generator.fromScene(room, 0.04)
  stage.environment = lightMap.texture
  stage.environmentIntensity = 0.64
  generator.dispose()
  room.dispose()
  stage.add(new HemisphereLight(0xfffcf9, 0xe8edff, 0.77))
  for (const [x,y,z,color,power] of [
    [-3,5,4,0xfff5e7,1.4], [4,2,2,0xe7f2ff,0.54], [1,3,-3,0xfff5e2,1.4]
  ]) {
    const lamp = new DirectionalLight(color,power)
    lamp.position.set(x,y,z)
    stage.add(lamp)
  }
  const camera = new OrthographicCamera(-1,1,1,-1,0.1,10)
  camera.position.z = 3
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const models = []
  let request
  function clear() {
    request?.abort()
    for (const model of models.splice(0)) {
      stage.remove(model)
      dispose(model)
    }
    renderer.renderLists.dispose()
    renderer.clear()
  }
  async function load(example) {
    clear()
    request = new AbortController()
    const { signal } = request
    async function fetchModel(side) {
      const url = './assets/models/case' + example.id + '/' + side + '.glb'
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error('Could not load ' + url)
      const data = await response.arrayBuffer()
      signal.throwIfAborted()
      const { scene } = await loader.parseAsync(data,'')
      if (signal.aborted) { dispose(scene); signal.throwIfAborted() }
      scene.traverse(node => {
        if (!node.isMesh) return
        const mat = node.material
        if (!node.geometry.attributes.normal) node.geometry.computeVertexNormals()
        if (!mat.metalnessMap) {
          mat.metalness = 0.03
          mat.roughness = 0.8
        }
        mat.side = DoubleSide
        if (mat.map) mat.map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy())
      })
      models.push(scene)
      stage.add(scene)
      return scene
    }
    try {
      const pair = await Promise.all([fetchModel('before'),fetchModel('after')])
      signal.throwIfAborted()
      models.splice(0,models.length,...pair)
    } catch (error) {
      if (!signal.aborted) clear()
      throw error
    }
  }
  function resize(width, height, pixelRatio) {
    const w = 2*Math.round(width*pixelRatio/2), h = Math.round(height*pixelRatio)
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w,h,false)
  }
  // Both views share one camera, a common origin and the same transform.
  // In particular, don't refit an asset after a part has been removed.
  function draw(yaw,pitch,zoom=1,span=1,stacked=false) {
    if (models.length !== 2) return
    const w = stacked ? canvas.width : canvas.width/2
    const h = stacked ? Math.floor(canvas.height/2) : canvas.height
    const aspect = w / h
    const half = Math.max(0.58 * span, 0.65 / aspect) / zoom
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.top = half
    camera.bottom = -half
    camera.updateProjectionMatrix()
    renderer.clear()
    renderer.setScissorTest(true)
    for (let i = 0; i < 2; ++i) {
      models[1-i].visible = false
      const model = models[i]
      model.visible = true
      model.rotation.set(pitch,-yaw,0,'XYZ')
      const x = stacked ? 0 : i*w
      const y = stacked ? (1-i)*h : 0
      renderer.setScissor(x, y, w, h)
      renderer.setViewport(x, y, w, h)
      renderer.render(stage, camera)
    }
    renderer.setScissorTest(false)
  }
  return { load, resize, draw, clear }
}
