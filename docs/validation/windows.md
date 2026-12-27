# Windows motion review · 27 December 2026

Production code dbbda85 on feat/liquid-continuum. The recovered baseline was 5860470. No public preview, deployment, tracking or merge. G4 remains open.

## Physical laptop

Acer Aspire AG14-71M, Intel Core Ultra 5 125H, 16,730,079,232 bytes of visible memory. Intel Graphics driver 32.0.101.8331, 1920×1080 at 60 Hz. Chrome 159.0.8154.113 through Playwright 1.66.1 in headless mode reported ANGLE Intel Graphics 0x7DD5 Direct3D11 vs_5_0 ps_5_0. These runs used the Intel GPU. Prior Linux SwiftShader numbers do not describe this machine.

Local Vite production preview, Balanced tier 1, DPR 1. Desktop drawing buffer 1280×720. The 390×844 touch viewport uses the same Windows GPU. There was no network throttling or cache reset within a route. Power and thermal conditions were not controlled. Windows reported battery status code 2 at a spot check. No field or physical phone claims.

## Reversible motion

Each short pass sends native scroll positions over a cosine round trip for two seconds per transition after a 550 ms lead-in. Samples come from the diagnostic rAF interval for submitted frames. FPS is 1000 divided by the median interval in ms. The trace can omit waits for assets and is not a GPU timer. Video encoding was off in these measurements.

| Segment | Baseline desktop p95 ms | Final desktop median FPS | Median ms | p95 ms | Over 50 ms / n | Portrait emulation p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Glass to orbit | 17.1 | 58.8 | 17.0 | 66.5 | 5 / 58 | 33.3 |
| Descent | 17.4 | 59.9 | 16.7 | 17.3 | 2 / 94 | 17.2 |
| Rover | 17.0 | 59.9 | 16.7 | 17.9 | 1 / 117 | 17.2 |
| Fracture | 17.1 | 59.9 | 16.7 | 17.2 | 0 / 120 | 17.2 |
| Portal | 17.1 | 59.9 | 16.7 | 33.4 | 1 / 103 | 18.0 |
| Waterfall | 17.5 | 30.7 | 32.6 | 66.7 | 11 / 63 | 17.3 |
| Whorl | 17.2 | 59.9 | 16.7 | 49.5 | 3 / 96 | 17.2 |
| Return | 17.4 | 59.9 | 16.7 | 17.0 | 0 / 120 | 17.2 |

Across the desktop sample the baseline had 5/921 over 50 ms and 17.2 ms p95. Final had 23/771 over 50 ms and 49.5 ms p95. This misses the V7 desktop limits of 1% and 22 ms. The final portrait sample had 2/944 over 50 ms, 16.7 ms median in every segment and 17.3 ms overall p95. The original portrait return crashed. Before prelinking, an intermediate desktop attempt stalled 1.116 s and failed the descent coverage check. Keep that trace separate. Short samples vary and do not establish the cause of a slowdown.

## Longer desktop checks

With recording disabled, 30 seconds per round trip gave the following results. Both missed the desktop p95 and long-frame limits. This is a targeted retest, with no 15-minute soak or thermal logging.

| Segment | Samples | Median FPS | Median interval | p95 interval | Over 50 ms | Median / p95 frame submission work |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Descent | 887 | 30.1 | 33.2 ms | 66.8 ms | 155 | 2.0 / 4.9 ms |
| Waterfall | 1,263 | 59.9 | 16.7 ms | 66.5 ms | 94 | 0.9 / 1.7 ms |

Reproduce in a fresh PowerShell session with `$env:SEGMENTS='3,10'`, `$env:SAMPLE_MS='30000'` and `$env:DESKTOP_ONLY='1'`, then run `node scripts/local-review.mjs timing extended`. The next profiling pass should separate shader startup, drawing, compositing and frame scheduling under controlled power conditions.

## Reproduction and evidence

Use Node 24, the lockfile and [Blender sources](../../assets-src/blender/README.md). From the repository root run the following commands, with port 4174 free for Playwright and 4176 free for local review. Close any manual preview first.

```powershell
npm.cmd run assets
npm.cmd run build
npm.cmd test
npm.cmd run browser
node scripts/local-review.mjs keys after
node scripts/local-comparison.mjs
node scripts/local-review.mjs record optimized
node scripts/local-review.mjs timing optimized
```

The comparison needs 20 keys at each width under .cache/before captured with the same script against the baseline build. Private .cache/after/comparison.html contains 40 before-and-after pairs. Local .cache/optimized holds live H.264 walkthroughs, recording traces and separate timing JSON. The desktop MP4 is 69.83 s at 1280×720 and the emulated portrait MP4 is 68 s at 390×844. Both cover all 18 segments. The browser screencast uses Chrome timestamps to fill a 30 fps timeline. It includes dropped or repeated frames, panel actions, a reverse chase, capability selection and the return to the hero. These are live sessions. The keys use frozen browser seeks, and older V10.2 films used offline assembly. No private media belongs under public or Git.

- Full validation at 0845568 with the local test configuration passed six raw glTF validations, Meshopt decode, repeat GLB hashes, production build, 13 unit and 10 Chrome browser tests. Vite warns about lazy Rapier. The local checkout contains four unit test files. Use these counts in preference to the historical cloud totals.
- 360 matrix captures passed with 144 matching forward and reverse semantic positions, 139 byte-identical JPEG pairs. Differences in five desktop hero/orbit pairs reached a mean absolute RGB channel error of 0.0462/255 in the worst pair, concentrated around Earth's limb. Maxima were 19 draws, 47,708 triangles and 2,480 points on desktop, 19 draws, 38,930 triangles and 980 points in portrait. This matrix precedes the final shader preparation and glass grid optimization.
- After optimization, build, typecheck, 40 keys and four targeted browser tests passed for reversed navigation, blocked texture, context loss and resize. The Windows preview now closes in process. Final JavaScript gzip sum was 251,210 bytes excluding lazy Rapier. This is not an initial transfer measurement.
- The opening still has a narrow inside curl. The glacial terrain, valley snow and island undersides are more angular than the reference. The portal rim, cloud coverage, droplet silhouette and trailing strand remain visible effects. Review at full speed and profile before raising geometry or texture budgets. Complete device, long-soak and accessibility acceptance plus deferred owner content before any separate release decision.
