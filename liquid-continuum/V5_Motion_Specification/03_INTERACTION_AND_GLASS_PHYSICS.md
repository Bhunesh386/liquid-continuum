# V5.0 — Interaction and glass physics
**Owner:** BHUNESH SHARMA | **Date:** 23 December 2026
Classification [R], [P], [V], [T], [O] as defined in 01. This design contract describes observable behavior and logical state; it does not select algorithms or rendering libraries.

## 1. Persistent glass entity

[R] A coherent optical material and continuous visual identity connects worlds. It may change topology, split and merge, and become ice or neural strands. Transform into the following recognizable silhouettes. Use restrained cobalt reflections, variable thickness, subtle caustics, highlight continuity, believable shadows and refracted underlying imagery. Avoid excessive bloom, opaque plastic, glaring text occlusion and unsupported visual claims.

| Scene | Authored shape | Transitional behavior | Stable interaction |
|---|---|---|---|
| Hero | Wide twisting optical loop | Droplet, ribbon, loop; expands to aperture | Local tilt and surface attraction |
| Earth | Orbital glass ring | Wraps planet; then extends to atmosphere | Ripple along ring, restrained parallax |
| THAWLINE | Crystalline glass ribbon | Freeze, fracture and macro close-up | Local highlight/ice response, not a global camera swing |
| LLM | Glass neural strands | Ice cracks become branches and nodes | Node pulse and proximity response |
| Verdant | Transparent path/ribbon between islands | Network node opens onto fantasy view | Gentle flow and cursor parallax |
| Lab | Droplets and separate experiment shapes | Water droplets become particles | Local deformation in Liquid Glass exhibit |
| About | Curved fingerprint strands | Gather particles into coherent ridges | Small local strand separation then reconnect |
| Capabilities | Horizontal strands, preview aperture | Strands separate then reunite | Selected divider and preview adapt |
| Contact | Original recognizable loop | Reform and optional return portal | Local ripple and action feedback |

[R] Change visual implementation only where a continuous effect can be preserved. A staged dissolve under an occluding portal/cloud/ice surface is acceptable. No need to literally simulate fluid dynamics through every scene; observable continuity, responsive control and speed trump simulation method.

### Input physics
Maintain authored geometry/transform at scroll progress p; additive local deformation never overwrites it. [P] For a normalized pointer projected to object surface, use proximity radius 8–14% of rendered object width, influence smooth to zero at radius. Maximum displacement at hover ~2–4% of object width; drag ~8–12%, clamped to avoid crossing important text and control surfaces. At release use critically or lightly underdamped restoring motion, settling to within 1% displacement in 200–500ms. Ripple amplitude starts subtle (1–2% local width), attenuates radially and over ~600ms. One active ripple chain per object; repeated taps can merge rather than accumulate explosive deformation. All values proposed. Drag begins only on deliberate interaction region or explicit handle, never captures page scroll from ordinary pointer/touch movement.

[P] Scroll velocity may stretch the glass by up to 8–12% along travel and increase secondary particle speed; ramp to zero at stop. Signed velocity determines direction; never depend on absolute delta accumulation. Scroll authored state remains reversible. Ambient breathing within 1–2% deformation, <=3° object rotation in stable reading scenes (Earth idle planet rotation separate). Optional camera parallax max ~2° yaw/pitch or projected 1–2% viewport shift, smooth to neutral on leave, suppressed during bridge or modal. No motion-induced button layout shift. Clamp lit highlights and disable any cursor-triggered full-screen flashes.

### Cursor and interaction affordances (SB13)

| State | Visual and behavior |
|---|---|
| Default | Small cobalt dot with ordinary native pointer preserved where needed |
| Link/button | Magnetic accent/outline, text remains legible; pointer semantics and focus ring |
| Over optical surface | Small refractive lens, distortion limited to artwork/display title, never text input |
| Over draggable region | Grab/grabbing affordance, explicit local scope |
| Experiment | Crosshair or native controls depending on operation |
| Reduced motion / touch | Native pointer, visible touch affordance, no decorative cursor |

[P] Custom cursor should be decorative, pointer-events none, not replace click targets or caret. Size 6–10px dot, 32–56px lens, maximum 80px at explicit drag focus. Native cursor fallback on touch, scrollbars, inputs, text selection, accessibility modes. Restore on pointer leave, tab blur, dialog open and renderer failure. Drag releases on pointer-up/cancel, Escape, blur or navigation. Never make cursor a compulsory feature.

## 2. Project information card (SB11–12)

[R] Explore Project triggers an in-page liquid-glass information panel for the selected project. It does not navigate externally. A consistent, readable overlay with dark/light content backing, a sculptural rim and local project motif. Maintain title, close control, tabs and preview. Avoid strong refraction over body text. No external link in place of Explore. Optional genuine repo/demo actions in the card may be individually elected if owner later approves verified destinations.

[P] Desktop panel 70–80vw max ~1180px, height fit content up to 85% of viewport. Interior has independent scroll region with pinned title, tabs and close. Smaller desktop/tablet adapts to stacked preview/content. Mobile uses bottom sheet described in 04. Primary action label "Explore project" with subtle expansion glyph. Do not imply external navigation with the diagonal arrow seen in generated images.

### Logical state contract
- **Idle:** project CTA is visible, reachable and usable. Nearby pointer can activate local highlight only.
- **Opening:** capture semantic scene ID, scroll S and local p, authored camera pose, active project, previous focused element, trigger geometry and any scroll container offset. Stop scene timeline and neutralize transient parallax. Pause expensive scene effects as needed. Open one modal and block background interaction; focus close or heading.
- **Open:** tabs and panel controls available. Retain a stable background at captured camera pose. Body scroll stays locked while internal panel scroll/touch is allowed.
- **Media expanded:** gallery preview opens larger within same dialog, back/close returns to gallery selection and internal offset.
- **Closing:** disable repeat opening while morph resolves; Escape and Close can interrupt opening/media. Animate back to current trigger position if visible; if layout changed use a short dissolve. Restore semantic anchor and saved local p (exact S when viewport unchanged), clear lock, refocus opener. Navigation requested while open closes safely then jumps to chosen target.
- **Error/fallback:** open ordinary readable modal immediately if glass effect unavailable. If preview missing show verified text and explicit "Preview unavailable" label; no blank or fictional screenshot.

| Opening p (event elapsed / 850ms proposed) | Visual |
|---:|---|
| 0 | Click CTA, capture state and prepare accessible dialog |
| .2 | Button attracts pointer, glass deforms and lifts |
| .4 | Droplet expands from button; background dims and gently defocuses |
| .6 | Organic rounded optical border becomes rectangular panel |
| .8 | Title and preview appear through clean masks |
| 1 | Stable readable content, close, tabs and gallery controls |

Close over ~600ms: content retreats (0–.25), rim contracts (.25–.75), droplet returns (.75–1). Reduced motion immediate or <=150ms fade. Interaction is nonblocking where possible; Escape available from opening onward. No forced zoom or accidental scroll jump.

### Content schema (verify facts before publishing)
| Tab | Required content |
|---|---|
| Overview | Project name/category, short accurate explanation, actual contribution, status, main genuine preview, notable features |
| Engineering | Verified stack, architecture, problems and decisions, tested performance only if dated and measured; limitations |
| Gallery | Actual media with accessible descriptions, thumbnails or clear next/prev, expanded view and position indicator |

| Project | Intended content, to verify from actual project before publication | Visual accent |
|---|---|---|
| EARTH//OS | Planetary exploration/geospatial intelligence, globe, earthquake data/replay and design decisions; clarify historical/live status | Orbital ring |
| THAWLINE | Browser game, heat management, towing and extraction, seeded world, gameplay and rendering choices | Frosted crystalline edges |
| LLM Orchestrator | Multi-agent work decomposition/orchestration; actual UI/workflow and supported providers verified | Fine neural lines |
| Chronicles of Verdant Skies | Fantasy exploration across a continuous island journey, world/art/game systems, actual current build and footage | Flowing glass paths |

Do not copy storyboard status, architecture diagrams or rover artwork into a factual case study without verification. Concept imagery can be marked "Illustrative concept". No fabricated achievements. Status (in development, released, etc.) must be confirmed. Captions distinguish genuine screenshots from concept renders.

### Acceptance [T]
For each of the four projects, open via click, Enter/Space and tap. Browse all tabs, expand media, Escape one level and close. Check no new tab/navigation, restored focus, scroll within 1 CSS pixel when viewport unchanged, exact normalized p on resize, no background timeline movement. Test rapid clicks, Escape while opening, missing media, browser back, refresh, touch scrolling and renderer failure. Overlays never obscure close or force a hover step. Only announce "Email copied" after actual success.

## 3. The Lab (SB07–09)

[R] Eight real, usable creative experiments. The collection is an irregular visual gallery with distinct sizes and visible names. Each has lightweight preview and opens a full interaction view within the portfolio (return to same gallery position). Preserve all eight even though the generated transition and Particle Universe sheets show two. Surprise Me chooses from available experiments (uniform selection or non-repeating cycle proposed), opens one clearly named; no random navigation away. Provide Reset, Close/back and short controls/help in every experiment. Stop/suspend resource-heavy simulation on hidden/close; initial state reset is intentional, preserve gallery scroll and selected experiment ID.

| ID | Experience | Primary interaction | Touch / keyboard alternative | State, reset and acceptance |
|---|---|---|---|---|
| 01 Liquid Glass | Reflective optical shape | Drag surface, click ripple, release | Drag handle or sliders for intensity/shape, buttons for ripple/reset | Bounded deformation, natural settle; reset returns canonical loop |
| 02 Particle Universe | Responsive particle field | Attract/repel, click creates vortex | Tap/drag attraction, toggle attraction/repulsion, arrows adjust focus, Enter applies vortex | Particles remain bounded, count adapts; vortex visible then dissipates, reset restores seed |
| 03 Gravity Playground | Miniature orbital system | Place bodies and drag velocity vector, adjust mass | Add body, directional/velocity controls and sliders | At least two interacting bodies, bounded energy/time step, pause/reset, no runaway/broken state |
| 04 Generative Geometry | Parametric sculpture | Adjust symmetry/twist/frequency, drag to rotate | Sliders, rotate buttons, keyboard arrows | Genuine procedural changes; New seed reproducible; reset standard parameters |
| 05 Fluid Simulation | Flowing colorless/cobalt material | Paint/drag velocity/ink through fluid field | Tap/drag paint, keyboard paint cursor and strength controls | Observable advection/flow response; pause and clear field; bounded input |
| 06 Procedural Terrain | Generated miniature landscapes | Seed/regenerate, orbit, adjust elevation/water | Seed field, Generate button and touch rotation or directional buttons | Same seed/params yields consistent terrain within implementation; reset defaults; no infinite generation |
| 07 Shader Playground | Optical distortion and lighting study | Change distortion, light, material and speed | Labeled keyboard/touch sliders, presets | Changes affect visuals, controls safe ranges; reset known baseline; if unsupported show alternate demonstration |
| 08 Physics Sandbox | Colliding objects | Pick, throw, spawn objects | Select object, direction/force controls, Add and Throw buttons | Objects visibly collide/respond; cap object count, clear/reset all, pause available |

[P] Start with one active simulation at a time, thumbnail previews static or lightweight when offscreen. Proposed controls have sensible bounded ranges; no technical physics accuracy promise. Prefer deterministic reset and fixed seed for repeatability where feasible. Display experiment mode and whether simplified. Each experiment needs at least one meaningful manipulable parameter and an observable result, independent of high-end effects. Low graphics must preserve useful interaction when feasible; offer text/step-by-step explanation if renderer fundamentally unavailable.

Experiment lifecycle (SB08): idle preview -> hover/focus -> click/tap opens (450–700ms) -> active simulation -> reset or pause as desired -> close (350–550ms) -> restore gallery. Focus inside, no background scrolling, Escape returns, keyboard alternative to dragging. Reduced-motion starts in paused or manually advanced mode for moving simulations; users may opt into movement locally.

## 4. Capabilities and Contact
Capabilities: seven titles from V3/V4 (Creative Development, Web Development, Game Development, Artificial Intelligence, Interactive 3D, Open Source, Automation). On pointer/focus/tap select, change preview and associated strand highlight; selected item stays visually emphasized, others remain legible. [P] Initial Game Development preview only if appropriate asset available; selecting another item changes within 180–350ms with no scroll change. Show an accurate one-sentence service and relevant project/experiment. No fake experience claims or progress bars. Keyboard can select items independently of hovering. Mobile stacks list with expandable content.

Contact: preserve "LET'S MAKE SOMETHING UNEXPECTED." with return of liquid loop. Start a Project opens a local enquiry interface or invokes explicitly chosen verified email action (final content/transport [O]). Copy Email uses actual confirmed contact address, shows confirmation only on successful clipboard write, offers selectable email text otherwise. View GitHub and LinkedIn only when correct links supplied. Jodhpur local time optional, dynamically formatted and unobtrusive. Availability truthful. Back to Top portal (SB14) optional animation tied to explicit click, cancelable; always restores hero and focus nav rather than playing entire reverse timeline.

## 5. Interaction QA
- Verify stable input response and geometry bounds at all scene anchors under slow, fast, reverse scroll.
- Check one modal/gallery/experiment at once, no orphan focus, no stuck drag, no leaked scroll lock.
- Test every Lab experiment with pointer, keyboard and touch, repeat Reset and close/open 10 times; no stale state or runaway memory growth.
- Test card 4 projects x 3 tabs and gallery expand/collapse; stale/invalid media gracefully explained.
- Verify content remains accessible even if custom cursor and background scenes fail.
