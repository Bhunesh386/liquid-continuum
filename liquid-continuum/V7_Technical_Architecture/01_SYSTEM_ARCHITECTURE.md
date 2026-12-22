# 01 — System architecture
## Baseline and boundaries
[A] Codex Cloud with Sculta, Graphify and Context7 installed in the cloud workspace, CLI-first. No required local tool or Blender. [P] Vite + strict TypeScript, imperative Three.js WebGL2, semantic HTML/CSS, targeted GSAP for event animations (license check; WAAPI fallback), native scrolling and pure timeline. No mandatory React, WebGPU, backend, Lenis, or second renderer. Pin versions only after installation and compatibility verification; V6 version claims are not independently verified. Use one package manager and committed lockfile. Static Cloudflare hosting proposed, not authorized.

## Runtime topology
Browser document owns content and navigation; scroll adapter measures actual section travel; pure timeline maps semantic segment/progress to camera, world and material state; scene coordinator owns loading and residency; renderer owns exactly one WebGL context; overlay manager owns dialogs and exclusive Lab execution. UI never depends on successful asset loading. A static HTML document with headings, project summaries, native links and controls remains the baseline; JS enhances it. Provide accessible project detail fallback in document if JS fails. Canvas decorative unless an exhibit needs a labeled interaction surface with equivalent controls. No remote API necessary for project storytelling.

## Proposed repository map
```
AGENTS.md
README.md
docs/{specs,decisions,validation,STATE.md,ASSETS.md}
design-reference/manifest.md
src/{main.ts,content/,ui/,styles/,timeline/,render/,scenes/,glass/,labs/,quality/,diagnostics/}
assets-src/{sculta,procedural,licenses}/
public/{assets,fallbacks}/
scripts/{setup,assets,verify}/
tests/{unit,browser,visual}/
```
Keep design reference binaries outside shipped public directory. Document exact names and hashes. Keep source and output separate. Do not store secrets or personal contact data beyond owner-approved public content.

## Contracts (illustrative interfaces, not implementation)
```ts
type SegmentPosition = { segmentId: string; p: number };
type Quality = 'high'|'balanced'|'low'|'static';
type AuthoredPose = { camera: CameraPose; glass: GlassPose; world: WorldPose; ui: UiPose };
interface SceneModule {
  prepare(signal: AbortSignal): Promise<void>;
  enter(): void;
  apply(pose: AuthoredPose): void;
  suspend(): void;
  dispose(): void;
}
interface LabModule {
  mount(host: SharedRenderHost, signal: AbortSignal): Promise<void>;
  step(dt: number): void;
  reset(seed: number): void;
  pause(): void;
  dispose(): void;
}
```
CameraPose, GlassPose, WorldPose, UiPose and SharedRenderHost are architecture placeholders, not existing APIs. Timeline must be pure and serializable, with no renderer dependency. Scene apply must be idempotent. No scene directly modifies scroll or overlay state. Resource registry owns shared textures/materials with reference counts; modules own unique buffers, render targets, workers and listeners. Abort stale requests and reject late completions by generation token. Dispose partial loads on error. Use single requestAnimationFrame scheduler; no competing loops. Stop on hidden tab; clamp dt on resume. Lab host temporarily suspends main rendering and uses same renderer with scoped state restore (viewport, clear color, tone mapping, render target, scissor). Restore main pose before first frame on exit.

## State ownership
App state: boot → readable → optional intro → browse; browse ↔ overlay; degraded graphics independent of all states. Overlay state: none/project/lab/contact; media expansion nested within project. Quality preference independent of active tier. Native scroll is canonical, authored pose is a pure function; optional smoothing only visual and cancels on anchor jumps. Ambient and pointer offsets never persist into authored pose. Freeze main timeline while overlay open. Restore from semantic segment and p; exact pixel position if layout unchanged. Resize remeasures sections and remaps semantic position. Keep content and camera state independent of quality and context-loss state.

## Renderer
Use single persistent WebGLRenderer with bounded DPR, no default heavy postprocessing, explicit color management, studio environment maps, reusable render targets. WebGL2 capability probe before enhancement; use actual framebuffer completeness tests for float targets. One primary transmissive surface with opaque backdrop; secondary glass uses environment/Fresnel approximation. No guarantee of glass-through-glass refraction. Shared material controller carries thickness, roughness, ice/cobalt tint, highlight orientation and deformation across representations. Use parallel-transport spline frames, variable radius, shader deformation and masked topology handoffs. Use procedural projected caustic texture/quad rather than photon tracing. Preserve palette: #F5F5F2 #080A0C #004CFF #A9E7FF #CCD1D4 #242729; no purple/violet/magenta/indigo effects. Validate composed pixels and owner visual review.

Hero typography: actual selectable semantic H1 plus synchronized rasterized opaque text plane at known depth; measure after fonts load and resize. Glass traverses front and back. Hide duplicate visible DOM ink only while alignment is validated; restore immediately on failure. Do not make support text refractive. Test selection and find-in-page. Fallback to crisp DOM plus specular foreground if sync fails; owner approves any reduction in optical weaving. No dependence on experimental browser APIs.

## Resource and error strategy
Maintain current scene and at most adjacent two scene slots; budgets take precedence over speculative preloads. Keep lightweight fallback for direct jumps; show matching stable composition while requested pack loads, never freeze navigation. Release previous scene only after new pose ready and boundary safe. Retry failed assets explicitly. Context loss: prevent default where recovery supported, suspend GPU work, show static view, retain semantic state/overlay, recreate resources from recipes and reapply pose; after one failed recovery remain static with retry control. No promise of exact simulation reconstruction; reset affected exhibit with clear explanation if snapshot unavailable.
