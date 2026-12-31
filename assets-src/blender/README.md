# Local Blender sources

Run `npm.cmd run assets` from the repository root. On Windows the exporter uses Blender 5.3 at its standard Program Files path. Set `BLENDER_PATH` for a different executable. The validated local version was 5.3.1. Background mode uses factory settings and three threads. No add-on or remote renderer is needed.

- `production.py` exports Z-up geometry with +Y forward and the glTF axis conversion. `vehicle.py` keeps the cabin, rocker and tire separate. Three.js handles four wheel transforms, steering, suspension, tread travel, lighting and snow response. Regenerate both detail levels with `npm.cmd run assets -- chassis wheel wishbone carriage snowtire`.
- `glacier.py` and `rift.py` author the gorge and pressure ridge. The browser combines their geometry with the fault, ablation, divide and cleavage maps. `conduit.py` exports the branching structure and optical braid at two densities for the neural passage.
- `vale.py` authors the valley, castle, outcrops, sails and vegetation. Three.js instances the outcrops and moves the sails independently. `whorl.py` samples the thirteen fingerprint ridges for the three-dimensional capability strands. Run `npm.cmd run assets -- whorl` to rebuild those controls.
- `curves.py` builds distinct wide and portrait studio meshes from periodic cubic sections. The optical.py control polygons pair two silhouette rails with depth, relief, shear and flute. The wide mesh has a compatible unfurl shape key. light.py bakes an octahedral studio probe and two scales of ray density into the small studio.webp atlas. The runtime reads the compact studio.json rail and retessellates the moving surface at the active quality. The script also samples the signal Bezier and chase camera location tracks. The bounded JSON samples are source data for reversible geometry and distance rails. The browser supplies scale, parallax, focal target, glass, portal and atmosphere shaders.
- `scripts/assets.mjs` checks raw GLBs, packs geometry with Meshopt, verifies decoded materials and triangle limits, and writes runtime files. The legacy Sculta sources remain available separately.

For a short Workbench highlight check, run the following PowerShell command. The private matcap image checks curvature and reflection continuity. Judge transmission and lettering in the browser.

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --factory-startup --threads 3 --python-exit-code 1 --python assets-src/blender/preview.py
```
