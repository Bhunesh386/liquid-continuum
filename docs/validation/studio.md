# V10.3 studio and Earth review

Runtime 56e4d1a, with timing on 14ec377, compared with the recovered 33dbaf0 production output in `.cache/after`. Same Windows machine and browser configuration as [V10.2L](windows.md). The review is private. G4 is open.

## Visual findings

- On desktop the old lower hook crossed the footer. The new fold returns under the S and the two lines of type now pass between the forward and returning surfaces. The V3 crest has a finer split highlight. The outer rim can still shimmer at DPR 1 and the lower fold compresses as it opens.
- On portrait the first line starts higher, the name is staggered and the narrow vertical loop is replaced by a broader diagonal crossing. The native menu now contains the main navigation at compact widths. The V3 role label is back. No availability, location or contact details were inferred.
- In the private film, the droplet becomes a travelling strand before the name resolves. Several arcs then wrap the Earth. V4 shows a single dominant aperture. The runtime uses a primary sweep with two independent, tapered passages around the disc. The earlier live capture exposed the fallback before the first twist. The follow-up holds the seed during shader startup and limits elapsed intro time per submitted frame.
- Compared with the earlier Earth, a darker terminator separates cloud relief from the lit coast and the sun clears the rear rim at 1280 x 720. The storm still stretches during descent. Clouds and lights are illustrative, with no live weather or population data.
- The four controls share a drawn perimeter. The panel interiors and later environments retain the previous production implementation. THAWLINE still needs layered snow shelves, more convincing suspension contact and less regular cliff silhouettes. Neural branch hierarchy, the portal, island undercuts, water and the later editorial interactions still need their own art passes.

## Frame intervals

Headless Chrome 159.0.8154.113 reported ANGLE Intel Graphics 0x7DD5, Direct3D 11 on the Acer. Balanced quality, DPR 1, 1280 x 720 desktop and 390 x 844 touch emulation. The phone viewport uses the same laptop GPU. No physical phone, power-controlled benchmark, soak or release claim.

The production preview sampled each native scroll round trip for 3.8 seconds after a 550 ms lead-in. The table uses the diagnostic animation frame intervals at submission with video encoding off. FPS is the reciprocal of the median interval. A wait for an unloaded pack can omit a submission. These intervals cannot isolate GPU cost.

| Passage | Desktop median FPS | Median ms | p95 ms | Over 50 ms / frames | Portrait p95 ms | Portrait over 50 ms / frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hero | 59.9 | 16.7 | 33.4 | 5 / 190 | 16.8 | 0 / 229 |
| Glass to Earth | 30.0 | 33.3 | 83.4 | 17 / 99 | 16.8 | 2 / 218 |
| Earth | 59.9 | 16.7 | 50.0 | 5 / 155 | 16.8 | 0 / 228 |
| Descent | 54.6 | 18.3 | 50.0 | 6 / 139 | 16.9 | 1 / 217 |
| Rover | 59.9 | 16.7 | 17.3 | 2 / 214 | 16.8 | 1 / 225 |
| Fracture | 59.9 | 16.7 | 33.5 | 3 / 188 | 16.8 | 0 / 229 |
| Portal | 59.9 | 16.7 | 50.0 | 4 / 184 | 16.8 | 1 / 227 |
| Waterfall | 59.9 | 16.7 | 66.6 | 13 / 138 | 16.8 | 1 / 222 |
| Whorl | 59.9 | 16.7 | 33.4 | 1 / 196 | 17.0 | 0 / 222 |
| Return | 59.9 | 16.7 | 33.4 | 0 / 203 | 17.2 | 0 / 216 |

Desktop p95 was 50.0 ms with 56 / 1706 intervals over 50 ms (3.28%). This misses the V7 22 ms and 1% limits. Emulation measured 16.7 ms median across all ten passages, p95 16.8 ms and 6 / 2233 intervals over 50 ms. The initial 3-second desktop pass on 458dd47 had a 512.4 ms submission during the first cloud crossing. After moving glass translation out of the sweep and prelinking the compositor, the descent sample had median 1.1 ms and max 60.4 ms submission time, compared to 3.8 ms and 512.4 ms earlier. Different sample durations and uncontrolled load preclude attribution. The orbital pass still needs profiling.

## Reproduce

The Blender source and export commands are in [the asset guide](../../assets-src/blender/README.md). Keep captures local. The comparison command expects the preserved baseline folder. Use another folder name for a fresh capture to retain these measurements.

```powershell
npm.cmd run assets
npm.cmd run build
npm.cmd test
npm.cmd run browser
node scripts/local-review.mjs keys studio103
node scripts/local-comparison.mjs after studio103 33dbaf0 V10.3
$env:SAMPLE_MS = '3800'
$env:SEGMENTS = '0,1,2,3,5,6,8,10,14,16'
node scripts/local-review.mjs timing studio103
node scripts/local-review.mjs record walkthrough103
```

## Validation

The Blender 5.3.1 export passed glTF validation and Meshopt decode for all six production assets. The moving glass uses the compact studio rail instead of a static mesh. Both viewport sizes loaded the six GLBs. The production build passed with the existing large Rapier chunk warning. All 15 unit tests and 11 Playwright tests passed.

The private matrix in `.cache/v103matrix` contains 360 Chrome stills, including 72 settled views over eight widths from 320 to 1920. All point, triangle and draw-call checks passed. All 144 reverse pairs matched segment, progress, scroll position and scene. Of these, 132 JPEG files matched byte for byte and 12 differed at the start of the route. Inspected samples had small pixel differences. The unit test separately checks the same vertex positions after reversing and switching quality levels at 34% of the orbital pass. This does not imply pixel equality throughout the film.

In the original review harness, selecting Balanced cancelled the opening while the glass was stretching. The subsequent startup change suppresses the pre-module title flash for up to 1.2 seconds in script-enabled browsers with motion allowed. Static content remains available if enhancement fails. Vite rebuilt the production output and all four affected Playwright retests passed, covering menu, history, blocked texture, context loss and reduced motion. The timing sample and route matrix above predate that startup-only change.

## Live captures

The corrected Chrome screencasts for 56e4d1a are in `.cache/walkthrough103`. Desktop runs 75.40 s at 1280 x 720 and portrait emulation runs 74.13 s at 390 x 844. Chrome delivered 3317 and 3772 live frames respectively. FFmpeg sampled the incoming timestamps at 30 fps, holding or dropping frames as necessary. These are silent real-time browser captures. Encoding load and the constant playback rate make them unsuitable for performance measurement. The film and all review media stay outside Git.

Both recordings include the full droplet stretch, twist and name reveal. The graphics preference stays on Auto through the opening before the Balanced route. Scripted native scroll interrupts the first passage at about 37%, backs up to 12%, advances to 23%, returns to zero and resumes. All 18 segments reported samples on both routes, including a reverse rover pass. Inspected decoded samples of both openings, orbital interruptions and contact returns. The test also checks the return to segment zero. The 40 before/after pairs in `.cache/studio103/comparison.html` are diagnostic stills at matched positions, separate from the live captures.
