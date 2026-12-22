# LIQUID CONTINUUM
## V5.0 — Motion design specification
**Owner:** BHUNESH SHARMA | **Date:** 23 December 2026 | **Status:** Design specification for review; implementation not started

### 1. Scope and authority

The owner approved V4's creative direction. V3 individual screen compositions and the 15 V4 storyboard sheets establish the visual language. This package translates them into a coherent interaction contract. Read 02 for the scene-by-scene timeline, 03 for interactive systems, 04 for mobile/accessibility and quality checks, and 05 for reference provenance.

Classification throughout:
- **[R] Requirement:** owner-approved creative direction or explicit product behaviour, or a necessary condition for preserving that behaviour. No implication of implementation verification.
- **[P] Proposal:** initial numeric value, composition adjustment, or interaction detail selected during V5. Tune through prototype testing and owner review.
- **[V] Visually verified:** observed in generated reference images, not working animation.
- **[T] Test target:** measurable future acceptance goal. No benchmark has been run.
- **[O] Open:** decision deferred to later content confirmation, research or architecture.

No renderer, framework, animation library, asset format, simulation implementation, hosting service or production cost is selected here. V6 is a separate task. Pre-rendered and real-time approaches can both satisfy the experience if they meet the motion and interaction contract. Do not start implementation from this package alone.

### 2. Creative contract

[R] One continuous cinematic scrolling experience for BHUNESH SHARMA, based in India. Inspired by Guillaume Zhu and Aristide Benoist, using an original identity. Every scene is a readable editorial composition with a compelling subject and a deliberate camera arrival. Visitors control the journey in both directions. The persistent optical-glass entity provides continuity, changing shape according to the world and reconnecting the opening and ending. The portfolio serves potential clients, collaborators and curious visitors.

| Element | Direction |
|---|---|
| Primary light | Porcelain #F5F5F2 |
| Primary dark | Ink #080A0C |
| Accent | Electric cobalt #004CFF |
| Optical highlights | Ice blue #A9E7FF, silver #CCD1D4 |
| Secondary | Graphite #242729 |
| Typography | Heavy condensed grotesk display; readable neutral supporting face; restrained mono metadata |
| Identity | BS monogram, BHUNESH SHARMA, blue availability dot when accurate |
| Material | Glass/chrome with variable thickness, controlled blue reflections and visible refraction |
| Project color | Natural colors of each world; maintain harmony and avoid purple/violet/magenta/indigo |

[R] No purple effects, generic dashboard styling, fake awards, speculative achievement claims, unreadable title overlaps or uniform project cards. Do not reproduce reference designers' website layouts. Do not use generated concept images as evidence of real project gameplay. V3 combined compressed overview is a section-order reference only.

[P] Explore Anton-like display lettering, Space Grotesk-like supporting type and IBM Plex Mono-like annotation. Final fonts and licenses remain open. Keep actual text selectable, semantic and accessible. Separate text from scene art so it can adapt to any device.

### 3. Experience structure

The persistent nav provides Index/Home, Work, Lab, About and Contact; Capabilities may be reached from About. Work opens a compact list of four projects or jumps to EARTH//OS. Keep nav accessible during cinematic transitions. At each destination, settle into its stable viewing composition; navigation should never force a visitor to scrub the entire journey.

| Scene | Stable view | Outbound bridge | Storyboards |
|---|---:|---:|---|
| Hero | 100 | 180 | 01, 02 |
| EARTH//OS | 120 | 220 | 02, 03 |
| THAWLINE | 120 | 300 | 03, 04, 05 |
| LLM Orchestrator | 120 | 200 | 05, 06 |
| Chronicles of Verdant Skies | 120 | 200 | 06, 07 |
| Lab | 250 | 150 | 07, 08, 09 |
| About | 120 | 120 | 09, 10 |
| Capabilities | 180 | 150 | 10 |
| Contact | 100 | 0 | 10, 14 |

[P] Units are **viewport-height scroll travel (vh)**, including stable zones and bridges. Total desktop virtual travel is 2750vh (27.5 viewport heights), plus one viewport of physical content for the pinned experience. These are travel budgets, not CSS element heights or mandatory waiting time. Lab reserves enough real content height for eight experiments; contact and all informational sections must allow ordinary reading if content grows. Mobile uses independent shorter budgets in 04. The timeline map in 02 is authoritative for desktop. Use viewport recalculation on resize while preserving scene/local progress, and keep the normalized scroll coordinate stable even when switching quality levels.

### 4. Global state and motion

[R] Scrolling forward/backward controls an absolute normalized timeline. No scroll hijacking, forced autoplay of scene transitions, compulsory snap or trapping wheel input. Native keyboard navigation, scrollbar dragging and touch must work. Navigation jumps can bypass motion. Scroll stop freezes the main camera at its current authored pose; only subtle bounded idle motion remains. Never drive primary motion by frame count or accumulated wheel delta. Direct jumps, refresh at an anchor, and reverse playback must resolve to the same authored pose.

[P] Motion layering:
1. **Timeline layer** determines camera path, scene visibility, glass shape/material, typography position and environmental transforms. Evaluate by absolute progress.
2. **Ambient layer** adds small periodic secondary motion (e.g. Earth rotation 0.5–1 degree/sec at rest, sparse snowfall, subtle glass oscillation). Blend/fade it out at boundaries and preserve the central pose. No drift in transition endpoints.
3. **Input layer** applies bounded cursor/touch deformation, optional parallax and spring settling. Never modify the underlying timeline coordinate.
4. **Overlay layer** handles modal project cards, experiments, contact and persistent navigation. Overlay state is independent of scroll.

[P] Use monotone smoothstep or cubic ease-in-out between authored keys, continuous tangent interpolation on camera tracks, and shortest-path orientation interpolation. Shape interpolation must handle topology changes with matched silhouettes, masks or staged merges. For scroll scrub use damped response with 200–400ms settling range, shorter on fast input. Never add an extra multi-second animation that fights scroll. Direct scroll jumps settle immediately or within 250ms; suppress long motion on anchor jumps. Idle motion ramps in below a small input velocity threshold, ramps out on resume, and is paused when backgrounded.

### 5. Typography and camera behaviour

[R] Reveal and exit text in sync with the primary scene path. Each stable pose must support reading comfortably even if motion is paused forever. Do not fade essential text due to elapsed idle time. During bridges outgoing content is removed before the most intense movement, and incoming text appears near arrival. Animating scale/translation/masks may not change reading order, actual heading structure or click target location unexpectedly. The glass only refracts selected display letter regions; all support text, navigation and card content remain clear.

[P] Reference screen composition coordinates are fractions of viewport width/height, not final world positions. Text safe area at least 4% width and 5% height, avoid important controls at crop edges. Camera perspective targets: moderate ~45° vertical field of view in settled desktop composition; 38–55° for travel; avoid abrupt focal length shifts. World-specific coordinates, near/far planes, depth budgets and asset units are to be calibrated after assets are chosen. No claim of physical camera calibration from static images.

| Animation | Proposed timing at normal playback |
|---|---|
| First-visit introduction | 1.8–2.4s, skip as soon as navigation or scroll begins |
| Text mask reveal (UI time only) | 500–900ms, scroll sequences use their normalized progress |
| Hover response | 120–220ms entry, 200–400ms settle |
| Local ripple | 450–800ms |
| Card opening / closing | 700–1000ms / 500–700ms |
| Card tab swap | 150–250ms |
| Lab expansion / exit | 450–700ms / 350–550ms |
| Copy feedback | 1.5–2s acknowledgment after confirmed success |
| Return-to-top portal | 600–950ms, cancelable; immediate reduced-motion variant |

[P] Ease entry gently, decelerate on arrival, use restrained overshoot for glass only (up to ~4% beyond target). Avoid overshooting the camera, scale or modal focus bounds. Text and buttons should stay anchored while hovering.

### 6. Navigation and operational states

- [R] Opening Explore Project always opens the corresponding in-page liquid information panel. No automatic external redirect, tab or page. Return to the exact saved scene and scroll position.
- [R] All four project presentations and the eight named Lab experiments remain in scope. The Lab interaction storyboard shows two experiments only; the V3 gallery governs the full inventory.
- [R] Hero, project content, Lab, About, Capabilities and Contact must be accessible even if enhanced visual effects fail or motion is disabled.
- [P] State transitions: loading -> readable shell -> optional intro -> browsing. Browsing can enter a project modal or experiment; while overlay is open, freeze main scroll and authored camera progress. Close returns to browsing. Navigation jumps clear transient pointer/hover state and close active overlay safely. Only one primary overlay at a time.
- [P] Intro plays on first full session visit only. Direct anchor or restored scroll bypasses intro. Provide visible Skip intro if animation delays interaction at all. Back to Top returns to final hero pose; it need not replay entry.
- [P] Keep optional sound off by default, only provide it if clean, licensed and tested; no autoplay. Never require audio to understand the site.

### 7. Scope and unresolved matters

[R] The next phase tests the difficult visual effects before full development. V5 defines what needs to happen, not a renderer-specific implementation. Core experience includes four projects, internal information panels, eight Lab experiments, personal narrative, capabilities, contact and mobile alternatives.

[O] Verify accurate portfolio copy, real project screenshots, project availability/status, permission and license for media, contact email, GitHub/LinkedIn URLs, artwork assets, whether any optional audio and Easter eggs are included. No invented URLs, statistics, testimonials, or work status. Start a Project can open a simple local enquiry panel or explicit verified email action; decide after content is confirmed. Availability must be true or omitted. No backend/mail submission assumed.

### 8. Acceptance checklist

- [T] At 0/20/40/60/80/100% of each bridge, composition and direction match 02 and 05. No sharp cut except a concealed material/scene handoff.
- [T] Freeze progress mid-bridge for 10 seconds; primary camera and authored scene pose stay fixed. Resume without a jump. Scrub backwards and forwards to same key with matching authored state.
- [T] Navigate directly to each project and content section using touch, keyboard and pointer; all essential content available without waiting for a cinematic transition.
- [T] Project panels and experiments restore exact prior normalized progress, active section and triggering focus after close. Modal interactions do not progress the scene.
- [T] Maintain correct project names and no purple accent across the reviewed keyframes. Compare to V3 individual references; preserve readability.
- [T] Test on Acer Aspire Go 14 and Samsung Galaxy A55, and representative browsers per 04. Record measurements rather than claim performance.

Decision register: V4 creative direction approved by owner. Numeric choreography in V5 is proposed for validation. Creative reconciliations: dedicated Storyboard 04 governs rover tracking; Storyboard 05 joins at its crystal close-up; Storyboard 06 uses the observed glass portal; 07/08 show Lab entry only, V3 governs all eight experiments; condensed full-page overview excluded from layout. No production code, asset generation or V6 research authorized by this document.
