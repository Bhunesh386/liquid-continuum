# Local Blender sources

Run `npm.cmd run assets` from the repository root. On Windows the exporter uses Blender 5.3 at its standard Program Files path. Set `BLENDER_PATH` for a different executable. The validated local version was 5.3.1. Background mode uses factory settings and three threads. No add-on or remote renderer is needed.

- `production.py` models in Z-up with +Y forward. Export applies bevels and the glTF axis conversion. The chassis and wheel stay separate. Three.js drives suspension, six steering and rolling transforms, tread, running lights and snow response.
- Crags and cedars are instanced, with billboard foliage in the distance. The floor and cliff wall fields remain parametric in Three.js. One small shared relief texture supplies ice and terrain detail. No new bitmap atlas or high-resolution bake is required.
- `curves.py` builds distinct wide and portrait studio meshes from periodic cubic sections. The optical.py control polygons pair two silhouette rails with depth, relief, shear and flute. The wide mesh has a compatible unfurl shape key. light.py bakes an octahedral studio probe and two scales of ray density into the small studio.webp atlas. The runtime reads the compact studio.json rail and retessellates the moving surface at the active quality. The script also samples the signal Bezier and chase camera location tracks. The bounded JSON samples are source data for reversible geometry and distance rails. The browser supplies scale, parallax, focal target, glass, portal and atmosphere shaders.
- `scripts/assets.mjs` checks raw GLBs, packs geometry with Meshopt, verifies decoded materials and triangle limits, and writes runtime files. The legacy Sculta sources remain available separately.

For a short Workbench highlight check, run the following PowerShell command. The private matcap image checks curvature and reflection continuity. Judge transmission and lettering in the browser.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --factory-startup --threads 3 --python-exit-code 1 --python assets-src/blender/preview.py
```
