import * as T from 'three'
import type { Controls } from './catalog'

// The timeline is held while one exhibit owns the renderer. Keep the
// drawing buffer and its WebGL context, including on portrait screens.
export function field(c: Controls, gpu: T.WebGLRenderer) {
  const box = new T.Vector4(),
    clip = new T.Vector4(),
    base = new T.Color()
  return (scene: T.Object3D, camera: T.Camera) => {
    const target = gpu.getRenderTarget(),
      test = gpu.getScissorTest(),
      alpha = gpu.getClearAlpha()
    gpu.getViewport(box)
    gpu.getScissor(clip)
    gpu.getClearColor(base)
    try {
      gpu.setRenderTarget(null)
      gpu.setScissorTest(false)
      gpu.setViewport(
        0,
        0,
        gpu.domElement.width / gpu.getPixelRatio(),
        gpu.domElement.height / gpu.getPixelRatio(),
      )
      gpu.setClearColor(0x03070a, 1)
      gpu.clear()
      gpu.render(scene, camera)
      c.ctx.drawImage(gpu.domElement, 0, 0, c.canvas.width, c.canvas.height)
    } finally {
      gpu.setRenderTarget(target)
      gpu.setClearColor(base, alpha)
      gpu.setViewport(box)
      gpu.setScissor(clip)
      gpu.setScissorTest(test)
    }
  }
}
