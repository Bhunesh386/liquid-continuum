# V5.0 — Mobile, accessibility and validation
**Owner:** BHUNESH SHARMA | **Date:** 23 December 2026
All measurements herein are proposed test targets [T] unless explicitly marked owner requirement [R]. No runtime or physical-device tests have been performed.

## 1. Mobile creative direction

[R] Preserve porcelain white, ink black, liquid silver and cobalt; keep the same narrative, four projects, eight experiments, information panels and contact. Mobile uses an intentionally framed portrait experience rather than a compressed screenshot of desktop. SB15 represents Hero, Earth, THAWLINE, sheet, Lab and Contact. Extend its language to AI, Verdant Skies, About and Capabilities. Keep readable text usable with touch, and don't rely on hover or drag only.

[P] Layout thresholds: compact < 600 CSS px, intermediate 600–1023, wide >=1024; choose also by pointer capability/aspect ratio, not user-agent. Test widths 320, 360, 390, 430, 768, 1024, 1440 and 1920. Use dynamic viewport measurement with safe-area insets; don't tie a timeline recalculation to every mobile browser toolbar pixel. On orientation change recalibrate once settled; preserve current semantic scene and normalized local progress. Content must reflow without horizontal scrolling at 320 CSS px and 200% text zoom.

| Scene | Portrait framing and motion |
|---|---|
| Hero | Stack BHUNESH / SHARMA, glass diagonally weaving across select glyphs, support copy below and compact BS/menu. Keep name within viewport. |
| Earth | Planet horizon lower frame, upper/left title and summary, bottom accessible action away from thumb/system bar. Abbreviate orbital travel while keeping spin and descent. |
| THAWLINE | Portrait canyon depth; rover lower/mid frame, title in clean light zone, CTA in reach; tracking camera follows, arcs with smaller rotation to limit discomfort. |
| AI | Neural strands behind/right of stacked LLM ORCHESTRATOR, dark quiet text area. |
| Verdant Skies | Use vertical depth with island landmarks and glass ribbon; text at high-contrast bottom/side backing. |
| Lab | Vary exhibit size within a one-column/two-column adaptable editorial gallery; all eight reachable by native scroll. Fullscreen experiments overlay with touch controls. |
| About | Glass fingerprint above or beside heading, biography in readable flow. |
| Capabilities | Stacked interactive seven-title accordion/list, selected preview below. No hover required. |
| Contact | Large stacked heading, glass behind readable text, contact CTAs in vertical touch-friendly stack. |

[P] Mobile scroll travel schedule, vh units (stable / bridge). Actual content may expand. All normalized bridge keys in 02 retained with shorter camera path, smaller parallax, simpler effects. Free-scroll content can override pinned lengths if text/experiments require more room. Never truncate content to fit budgets.

| Scene | View | Bridge | Start | Next start |
|---|---:|---:|---:|---:|
| Hero | 80 | 100 | 0 | 180 |
| EARTH//OS | 90 | 130 | 180 | 400 |
| THAWLINE | 90 | 160 | 400 | 650 |
| LLM Orchestrator | 90 | 120 | 650 | 860 |
| Verdant | 90 | 110 | 860 | 1060 |
| Lab | 350 | 90 | 1060 | 1500 |
| About | 140 | 70 | 1500 | 1710 |
| Capabilities | 200 | 90 | 1710 | 2000 |
| Contact | 120 | 0 | 2000 | 2120 |

Total proposed 2120vh. Rover tracking takes 100vh, crystal > AI 60vh within THAWLINE bridge. Map desktop-to-mobile by named segment and local progress; preferred accessibility mode may bypass pinned animation entirely. Resize mid-overlay preserves active modal, tab, scroll content and restore anchor.

### Gestures and controls
- [R] Native vertical swipe advances/reverses. Never prevent normal document scrolling as a side effect of touching decorative glass.
- [P] Touch glass via single deliberate tap/ripple or designated drag handle. Experiment gestures belong to explicit bounded interactive surface while the experiment is open. Provide visible controls for pinch/rotate alternatives; never disable browser zoom globally.
- [P] Tap CTA opens sheet immediately. Preview interaction is discoverable with an explicit button or label. No double-tap requirement. Long press, swipe-down dismissal and pinch are optional enhancements; always include close button.
- [P] Standard touch target at least 44x44 CSS px, comfortable spacing. Keep close/navigation accessible above safe-area insets. On small or zoomed viewports allow full-screen dialog.
- [P] Mobile card sheet: 85–95% of effective viewport height when expanded; top handle and clear Close, title, tabs (horizontally scrollable if needed with visible cues), vertically scrolling content. Sheet height may collapse only by explicit control or deliberate gesture at top of content, no accidental dismiss while reading. Body remains locked; allow internal scroll and keyboard/AT navigation; preserve local p on close. Keyboard opening for forms must not hide focused field.

## 2. Accessibility and inclusive motion

[R] All essential interactions work through pointer, touch and keyboard. Provide equivalent content in low graphics/reduced motion with no prerequisite camera sequence. Use accessible semantic DOM content as primary information, graphics decorative unless they convey essential information (then supply accessible text alternative). Keep document landmarks, one main h1, meaningful headings and logical reading order, concise labels and alternative text for genuine project media. Avoid fabricated captions.

[P] Aim for WCAG 2.2 AA as future acceptance target; compliance not claimed. Provide skip-to-content link; persistent visible nav and menu; visible focus ring, keyboard traversal corresponding to reading order, native scroll and PageUp/Down/Home/End. Hidden visual elements never trap focus. In modal, focus moves to the dialog and stays within active controls, Escape closes, return to opener. Announce meaningful state via polite status messages; no live announcements of every scroll position or animated particle. Screen readers may access project headings and descriptions without rendering canvas. Allow normal text selection and find-in-page where possible.

[P] Contrast targets: normal body/control text >=4.5:1, large text >=3:1, visible focus/meaningful graphic affordance >=3:1 against adjacent surfaces. Measure final composited background (multiple animation keys) rather than raw color swatches. Use solid/semi-opaque backing behind dialog and navigation text; do not put copy through glass. Avoid rapid flashes; no effects exceeding 3 flashes/second. Persistent ambient motion gets a Pause motion control, respecting system setting and session choice. Provide sound off by default and captions/transcript for any meaningful audio/video.

### Reduced-motion mode
- Skip timed intro and bypass cinematic camera flights. Render stable project key poses and ordinary document flow with headers, screenshots and Explore buttons.
- Disable scroll-linked rotations, zooms, parallax, velocity stretching, optical cursor, animated ripples and ambient particles. Short <=150ms opacity changes optional; immediate content is acceptable.
- Glass remains recognizable in static poses. Project panels and experiments remain fully reachable; use simple non-morphing modal transitions. Lab simulations paused until user explicitly begins; provide reset/pause and reduced-visual variants.
- Back to Top jumps via standard nav, no portal. Preserve same content and anchor IDs. Toggling pause/reduced motion does not lose reading or active project state.

### Recovery and loading
[R] Readable portfolio available even if enhanced graphics are unsupported, lost or slow. [P] Shell/hero copy must be visible immediately with a scoped loading fallback; never block navigation on an asset pack. Never render a black/blank screen on scene failure. Keep matched static frame, text and modal interactions. Asset failure can be retried without reloading whole page. If context loss occurs, restore active scene at normalized progress and last active card or fall back to readable static route. Keep quality selection independent of progress. Pause when document hidden; avoid background audio/simulation. No persistent personally identifying performance telemetry without consent.

## 3. Proposed performance acceptance budgets

These are initial engineering targets for V6/V7 evaluation, not verified measurements or stack constraints. Target Acer Aspire Go 14 with Intel Core Ultra 125H and Samsung Galaxy A55 available for testing. Use physical devices before declaring success. Desktop and phone may use different effects but same compositions and content. Test 60 Hz presentation; high-refresh can be supported if budgets allow.

| Metric | Desktop target | A55 target | Measurement |
|---|---|---|---|
| Steady scroll/ambient FPS | median >=58 FPS, p95 frame interval <=22ms | median >=55 FPS, p95 <=25ms in adaptive tier | 30s sample per heavy transition and rest, visible tab |
| Long frames | frames >50ms <=1% | frames >50ms <=2% | frame interval log during scrubbing |
| Input responsiveness | p95 action visual feedback <=100ms | p95 <=150ms | pointer/touch to first changed visual frame, separate from animation completion |
| First usable shell | <=2.5s on representative broadband | <=3s on controlled mobile network | cold-cache nav until readable heading + working nav; capture network conditions |
| First scene visual ready | <=4s | <=5s | cold cache at controlled connection, no blocker to content |
| Initial compressed transfer | aim <=1.5MB | aim <=1MB | total prior to shell and first meaningful content; record actual asset/JS breakdown |
| Layout stability | cumulative shift <=0.1 | <=0.1 | exclude intended scroll transforms, measure loading layout |
| Scroll restore | <=1 CSS px | <=1 CSS px | unchanged viewport, compare scroll and local progress; resizing preserve semantic p |
| Stability | no crash, context loss recovery/fallback; no monotonic resource growth | same, and no unusable throttling | 10 traversals, 15-minute session, repeat open/close |
| Reduced motion and low tier | all content/interaction pass | all content/interaction pass | full keyboard/touch walkthrough |

[P] If target framerate impossible in high optical mode, step down dynamic resolution, reflection/refraction detail, particle counts, environmental detail and secondary shadows. Use a lower tier only when needed and restore cautiously with hysteresis; preserve main camera timing, UI and selected shape. Example trial policy: degrade after >=3 seconds consistently below target, reassess after >=10 seconds stable, never oscillate during quick scrubs. Provide manual Motion/Graphics setting (Auto / High / Balanced / Low, optional static mode). A 30 FPS stable minimal enhanced tier may be acceptable only with owner validation if still fluid enough; static reduced-motion mode always valid for accessibility. No rendering stack, device memory limit or exact asset pipeline chosen at V5.

## 4. Validation matrix and release criteria for later phases

| ID | Scenario | Pass evidence |
|---|---|---|
| M01 | Desktop forward and reverse each bridge, six keys | screenshots + recording, composition/poses match, no jumps |
| M02 | A55 touch scroll: slow, fast, reverse, stop | video + frame/interaction trace, all 9 scene anchors reachable |
| M03 | Direct nav and refresh at #work and scene anchors | correct destination, no long autoplay |
| M04 | Resize/orientation/browser toolbar change mid-bridge | normalized phase preserved, no scroll snap or clipped content |
| M05 | Open/close all four project cards 10 cycles, tabs and gallery, fast repeat/Escape | state, focus and scroll restored; no forced external nav |
| M06 | All eight Lab experiments, keyboard/touch reset, close and Surprise Me | functional interactions and no background progression |
| M07 | Contact action, clipboard permission denied/failure | success only after actual copy, fallback available |
| M08 | Tab through entire site, screen-reader pass (e.g. NVDA/VoiceOver/TalkBack where available) | semantic labels, order, modal trap/restoration, no canvas-only content |
| M09 | Reduced-motion setting before load and during use | no forced cinematic flight; content/controls usable |
| M10 | Responsive widths/text zoom, landscape/portrait, modal and experiment | no horizontal overflow, clipping or unreachable control |
| M11 | Simulated slow/offline failure and graphics context loss | readable fallback, interaction retained or graceful explanation |
| M12 | Chrome/Edge desktop, Firefox desktop, Chrome Android, Safari iOS if available | actual results per browser, note untested devices |
| M13 | Cold-load, heavy bridge and active Lab performance, 15-min soak | raw timing/transfer/resource/thermal observations, target comparison |
| M14 | Asset honesty, typography and palette review against manifest | project media verified/labeled, names correct, content readable, no forbidden accent |
| M15 | Return-to-hero, cancel mid portal, nav during opening | stable destination and no stranded overlay/scroll lock |

[T] Before production implementation decisions: prove hero glass, hero-to-Earth, and one liquid card at intended quality on laptop and phone. Measure and choose renderer/asset strategy later. Before eventual launch all content, navigation, accessibility and all four cards/eight experiments must work. Performance failures require a documented fix, tested adaptive fallback or owner-accepted tradeoff. Do not mark any runtime test as passed based on images.
