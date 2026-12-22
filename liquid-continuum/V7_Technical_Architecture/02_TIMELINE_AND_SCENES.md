# 02 — Timeline and scene architecture
[R] V5 02 and 04 are authoritative for six-key camera compositions. [P] Initial desktop/mobile segment lengths below; content may expand. Stable zones are readable indefinitely. No forced snap or scroll hijack. Scroll travel is not total document height. Measure actual anchor boundaries, use svh for stable mobile travel and normal flow for expanded content. Segment IDs distinguish stable and bridge even within same project.

| Segment | Desktop start–end vh | Mobile start–end vh | Storyboard |
|---|---:|---:|---|
| hero | 0–100 | 0–80 | 01 |
| hero-earth | 100–280 | 80–180 | 02 |
| earth | 280–400 | 180–270 | 02 |
| earth-thaw | 400–620 | 270–400 | 03 |
| thaw | 620–740 | 400–490 | 03 |
| rover | 740–920 | 490–590 | 04 |
| ice-ai | 920–1040 | 590–650 | 05 |
| ai | 1040–1160 | 650–740 | 05 |
| ai-verdant | 1160–1360 | 740–860 | 06 |
| verdant | 1360–1480 | 860–950 | 06 |
| verdant-lab | 1480–1680 | 950–1060 | 07 |
| lab | 1680–1930 | 1060–1410 | 08 |
| lab-about | 1930–2080 | 1410–1500 | 09 |
| about | 2080–2200 | 1500–1640 | 09 |
| about-cap | 2200–2320 | 1640–1710 | 10a |
| capabilities | 2320–2500 | 1710–1910 | 10 |
| cap-contact | 2500–2650 | 1910–2000 | 10b |
| contact | 2650–2750 | 2000–2120 | 14 |

Desktop 2750vh, mobile 2120vh. Compute p=(scroll-start)/(end-start), clamped; use measured boundaries rather than raw global percentage after reflow. Define half-open intervals except last; boundary poses identical. Camera path arc-length spline and quaternion shortest-path interpolation; monotone ease per key, continuous tangents and matched horizon/exposure at seams. Separate desktop and portrait tracks. Exact world coordinates deferred until actual assets; use subject-relative V5 framing. FOV starting 45° desktop, 52–58° portrait; tune. Direct jumps cancel smoothing, intro and pointer effects. Freeze camera when stopped; ambient offsets ramp to zero at bridges. Scroll smoothing optional 200–400ms, immediate/≤250ms jumps. Never change authored state by accumulated dt.

## Six-key engineering map
Each row lists p=0/.2/.4/.6/.8/1 in order. Refer to V5 for precise visual composition and typography masks; this table specifies rendering implementation.

| Bridge | Camera and world | Glass and type |
|---|---|---|
| SB01 intro (2.2s proposed, no scroll cost) | studio hold / pullback / spread / settle / hold / hero | droplet / ribbon / twist / BHUNESH / SHARMA / complete loop; skip on input |
| SB02 | hero / push toward loop / aperture / emerge space / horizon rises / orbital pose | loop / open / title gone / orbital ring / Earth title enters / settled |
| SB03 | orbit / oblique polar approach / horizon dive / cloud mask / canyon / rover composition | ring / elongate / ice edges / matched cloud seam / ribbon / frozen border |
| SB04 | rest / depart and front-to-rear arc / low rear chase / side tracking / crystal approach / peel away | title / title gone and tracks / snow / ice highlights / crystal grows / macro |
| SB05 | crystal macro / fracture / luminous cracks / neural branches / dark network / AI settled | no duplicate rover departure; ice becomes strands, AI title only near arrival |
| SB06 | neural view / follow filament / glass node / enter aperture / floating islands / Verdant settled | strands converge / portal sphere / refractive view / masked handoff / ribbon / title |
| SB07 | islands / fly toward waterfall / mist / droplet macro / dark particle field / Lab gallery | ribbon to water to droplets to particles; Lab title near arrival |
| SB09 | Lab / collect droplets / converge / curved ridges / fingerprint / About | particles to silver fingerprint; dark to porcelain with gradual exposure |
| SB10a | About / approach ridges / separate / align / reveal list / capabilities | fingerprint becomes dividers and preview aperture |
| SB10b | capabilities / withdraw preview / strands reunite / dark transition / loop / Contact | clear title and CTA at arrival |
| SB14 event | contact / explicit return / loop portal / hero reveal / settle / hero | cancelable 600–950ms; direct accessible jump alternative |

## Scene production
Hero: procedural Bishop-frame variable-radius loop, studio reflection cards/environment, caustic plane, actual DOM copy. Earth: lightweight globe, attributed planetary textures, atmosphere/cloud shell, deterministic rotation and orbital ring; no live geospatial data requirement for portfolio representation. Descent: separate coordinate scales; mask swap behind dense cloud while matching horizon, direction, speed and exposure in both directions. THAWLINE: one rover model, named wheel pivots, route arc length s(p), wheel angle s/r, analytic suspension from terrain sampling; tire tracks reveal by route distance, snow seeded by path parameter; no accumulated physics in scroll state. Canyon low-poly foreground, layered distant vistas, no literal geographic claim. Ice macro fracture shader then neural instanced nodes and spline tubes; no duplicated rover departure. AI: accurate project text, procedural network, no fake live metrics. Verdant: real-time near islands, Sculta structures, procedural vegetation, layered licensed/illustrative parallax vistas; waterfall particles and droplet portal; no scroll-scrubbed video baseline. Lab: irregular gallery of eight static previews; only selected exhibit runs. About: fingerprint spline ridges, particle assembly. Capabilities: seven strands and selected preview, no hover-only requirement. Contact: recognizable original loop, truthful availability, no automatic external navigation.

Seam test: capture six keys plus just before/after each seam, forward/reverse and direct seek. Compare authored pose numeric equality at same p, screenshots with ambient disabled, continuity of silhouettes and lighting. Use static fallback on loading without losing navigation. SB15 portrait framing is separately authored, not cropped desktop.
