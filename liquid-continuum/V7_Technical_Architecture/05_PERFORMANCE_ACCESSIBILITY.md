# 05 — Performance, accessibility and recovery
All numeric budgets are proposed targets, not measured results. V6 reference laptop Acer Aspire Go 14 is no longer assumed available; current laptop specifications unknown. Record actual desktop browser/CPU/GPU/RAM/refresh rate at Gate 0. A55 remains proposed mobile reference, confirm access. iPhone Safari physical test required for unqualified cross-platform pass; unavailable hardware is explicitly conditional, never mark passed by emulation.

| Metric | Desktop | Mobile |
|---|---:|---:|
| Initial JS gzip | ≤220 KB | ≤200 KB |
| All scene/Lab JS gzip excluding lazy physics WASM | ≤650 KB | ≤650 KB |
| Initial critical transfer | ≤1.5 MB | ≤1.0 MB |
| Incremental heavy scene | ≤2.5 MB | ≤1.5 MB |
| Procedural scene incremental | ≤400 KB | ≤400 KB |
| Active textures estimated GPU bytes | ≤90 MB | ≤50 MB |
| Active geometry estimated GPU bytes | ≤25 MB | ≤12 MB |
| Active render targets estimated GPU bytes | ≤45 MB | ≤12 MB |
| Draw calls | ≤40 (hero/earth/AI ≤15) | ≤25 |
| Visible triangles | ≤80k | ≤40k |
| Main scene particles | ≤3000 | ≤1000 |
| Main-thread frame work | ≤4ms | ≤5ms |
| Median FPS / p95 frame interval | ≥58 / ≤22ms | ≥55 / ≤25ms |
| Frames >50ms | ≤1% | ≤2% |
| p95 action feedback | ≤100ms | ≤150ms |
| Usable shell / hero ready | ≤2.5s / ≤4s | ≤3s / ≤5s |
| Scroll restore same viewport | ≤1 CSS px | ≤1 CSS px |
| CLS / LCP / INP target | ≤0.1 / ≤2.5s / ≤200ms | same |

MB/KB decimal for transfers; GPU estimates report bytes and MiB explicitly. Account for all attachments, depth, mip levels, multisampling and ping-pong targets, not just texture file size. Renderer counters are proxies, not total device VRAM. Avoid double-counting shared resources. Lab-specific caps in 03 may override main-scene particle/triangle budgets only while main rendering suspended. Track build compressed chunks and actual cold transfer including fonts/decoders. No field p75 claim from synthetic tests.

## Quality policy
High: DPR cap 1.5–2, transmission 0.75–1x, optional hero backside pass only if measured. Balanced: DPR ≤1.5 Android/≤1.75 iOS, half-res transmission, no MSAA, fewer particles, baked caustic. Low: DPR 1, environment/matcap glass, no transmission target, simplified geometry and shadows. Static: semantic flow and stable images, no WebGL. Auto starts conservatively, downgrade after ~3s sustained poor frame time, upgrade after ≥10s stable with cooldown; avoid oscillation, ignore hidden/loading samples and avoid quality switch at optical seam if safe. Manual quality and motion preferences separate. 30 FPS stable enhanced floor only with owner acceptance. Never reduce content, interaction or timeline to improve FPS.

## Measurement protocol
Record commit, build hash, device/browser, refresh, tier, resolution, power/thermal state, network profile, cache state. 30s samples per heavy transition and stable view, forward/reverse, rapid scrubbing and active Lab; log raw rAF intervals and CPU timing, GPU timer queries only if supported and disjoint false. Ten traversals and 15-minute soak; repeated 10 open/close cycles per overlay, check resource counters after GC opportunity and trend, not exact heap equality. Cold load three runs per device with controlled network, record median and all raw results. Cloud software rendering useful for regression screenshots, never substitute for physical FPS. Use actual phone and current laptop via authorized preview; no mandatory local install. Compare high/low visual keys against V5 and owner review.

## Accessibility and responsive layout
WCAG 2.2 AA target, not certified. One H1, landmarks, skip link, persistent nav Index/Home, Work, Lab, About, Contact; Capabilities reachable from About. Real semantic content, logical focus order, visible focus, no hidden focusable elements, native PageUp/Down/Home/End and scrollbar. Contrast body ≥4.5:1, large text/UI/focus ≥3:1 against composited backgrounds across keys; solid scrims behind text. No rapid flashes; pause motion control. Respect prefers-reduced-motion on load and change; skip intro, no camera flights, ambient particles, pointer lens, velocity stretch or parallax; ordinary document flow and static glass, same anchors and controls. Lab paused/manual advance until opt-in. Preserve selection and find-in-page. Use 44px touch targets, safe-area insets, svh stable timeline, dvh dialog, no global zoom disable. Test 320/360/390/430/768/1024/1440/1920 widths, 200% text zoom and orientation changes. Allow content to expand; no clipping or horizontal scroll. Screen reader manual checks NVDA/VoiceOver/TalkBack where available. Automated axe zero serious/critical findings is necessary not sufficient.

## Failure scenarios
Network/asset failure: matched static fallback and retry, all content available. WebGL unavailable/context loss: retain state, restore or static fallback. Reduced motion: ordinary flow. Low memory/thermal: adaptive tier. Hidden tab: pause render and simulation, no catch-up. Font failure: fallback font, remeasure, disable misaligned refraction. Clipboard denial: selectable email, no success claim. Overlay animation failure: native dialog and finally unlock. No unconsented identifying telemetry.
