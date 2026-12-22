# V5.0 — Scene transition timelines
**Owner:** BHUNESH SHARMA | **Date:** 23 December 2026
See 01 for definitions and authority. All numeric values below are [P] starting choreography; all scene ordering, scroll control and internal exploration requirements are [R]. Static storyboard images demonstrate intentions, not validated motion.

## 1. Coordinate convention and reading zones

Let S be virtual forward scroll travel in viewport-height units. An actual scroll container needs travel equal to the sum of segments; normalize S using the effective viewport height. Let p be local progress = clamp((S - start)/(end - start), 0, 1). For an arbitrary normalized global progress g, S = 2750g. Use adjacent inclusive boundary poses with the same authored state at the shared endpoint. Poses are keyed to p, not time. On resize map old scene and p to new S. For mobile mapping see 04.

Camera descriptions below use subject-relative framing. Screen anchor (x,y) is expressed in fractions from top-left, scale is fraction of visible viewport height unless noted. FOV is relative to settled scene lens; values are illustrative starting targets. Smooth path tangents, matched start/end velocities and matched lighting avoid visual seams. Design exact 3D coordinates only after models and camera scale exist. All typography must be hidden from keyboard focus when unavailable visually; persistent navigation remains.

| Segment | S start | S end | Travel | Type |
|---|---:|---:|---:|---|
| Hero view | 0 | 100 | 100 | Stable |
| Hero > Earth | 100 | 280 | 180 | SB02 |
| Earth view | 280 | 400 | 120 | Stable |
| Earth > THAWLINE | 400 | 620 | 220 | SB03 |
| THAWLINE view | 620 | 740 | 120 | Stable |
| Rover tracking | 740 | 920 | 180 | SB04 |
| Crystal > AI | 920 | 1040 | 120 | SB05 |
| AI view | 1040 | 1160 | 120 | Stable |
| AI > Verdant Skies | 1160 | 1360 | 200 | SB06 |
| Verdant view | 1360 | 1480 | 120 | Stable |
| Verdant > Lab | 1480 | 1680 | 200 | SB07 |
| Lab view | 1680 | 1930 | 250 | Stable, independently browse |
| Lab > About | 1930 | 2080 | 150 | SB09 |
| About view | 2080 | 2200 | 120 | Stable |
| About > Capabilities | 2200 | 2320 | 120 | SB10 part 1 |
| Capabilities view | 2320 | 2500 | 180 | Stable |
| Capabilities > Contact | 2500 | 2650 | 150 | SB10 part 2 |
| Contact view | 2650 | 2750 | 100 | Stable |

**Total:** the authoritative sum is 2750vh (27.5 viewport heights). Use g = S/2750; the listed S values are canonical. The stable zone means the title and CTA are fully readable throughout, with subtle ambient motion. Within the Lab, allow ordinary vertical scrolling or pagination across eight exhibits. The Contact stable travel includes the footer and can expand for responsive content. Direct nav anchors: hero 0, earth 280, thawline 620, ai 1040, verdant 1360, lab 1680, about 2080, capabilities 2320, contact 2650. Mobile and reduced-motion variants map by semantic scene and phase, not fixed pixel offset.

## 2. SB01 — The Awakening (time-based, no scroll cost)

Map introductory elapsed time over 2.2 seconds; skip on scroll, nav or reduced motion.
| p | Camera & composition | Glass and type |
|---:|---|---|
| 0 | Front-facing porcelain studio, droplet centered | Small silver droplet; real nav and heading available to AT |
| .2 | Same camera, small pullback as ribbon extends | Elongate horizontally; soft shadow |
| .4 | Sculpture spreads across central ~75% width | Twist toward infinity-like form |
| .6 | Camera settles toward V3 hero framing | BHUNESH masked reveal, glass depth layers |
| .8 | Hold composition | SHARMA staggered reveal; nav and copy visible |
| 1 | Match hero stable pose and SB02 start | One continuous optical loop, blue reflections; all controls active |

Hero display: name takes foreground, small supporting text lower left, location and scroll cue lower right; glass spans diagonally across name but does not erase characters. Idle: subtle deformation as in 03.

## 3. SB02 — Hero to EARTH//OS (180vh)
| p | Camera & environment | Glass & typography |
|---:|---|---|
| 0 | Hero pose | Name fully readable; liquid loop |
| .2 | Push toward right-hand loop, mild yaw, 1.15x framing scale | Name separates left/up and right/down; loop opens |
| .4 | Traverse loop's inner aperture; rim fills edges | Name gone; stars and Earth visible through glass |
| .6 | Emerging space, camera pulls orbital subject into view, Earth centered near (.55,.55) | Loop becomes orbital ring; background now ink |
| .8 | Earth horizon rises into lower half, slow planet rotation (~20–35° total during bridge) | Ring aligns with planet; 01 and title enter upper left |
| 1 | Hero-sized planetary horizon, sun right; camera near tangent angle | EARTH//OS readable, Explore available; ring settles |

Use shared portal aperture at .4 to conceal world handoff if needed. Earth rotates as a function of scroll with stable ambient rotation blended separately. Match SB03 starting frame. Do not use project CTA during transitional title crop.

## 4. SB03 — EARTH//OS to THAWLINE (220vh)
| p | Camera & environment | Glass & type |
|---:|---|---|
| 0 | Orbit hero pose, Earth and daylight horizon | Full Earth title/CTA |
| .2 | Camera approaches planet from oblique side, yaw toward polar land; rotate planet | Title slides out and fades; ring stretches toward atmosphere |
| .4 | Dive along curved horizon, descending toward clouds; Earth shifts down and away | Ring narrows/elongates, crystalline edges form |
| .6 | Fill view with clouds and snow haze; forward descent, mountain silhouettes resolve | Edge reflections match ice; hide surface-scale seam behind cloud |
| .8 | Break into frozen canyon, small rover visible ahead near left third | Crystalline ribbon follows valley, white typography region emerges |
| 1 | Match THAWLINE split composition, landscape left and title right across boundary | Show 02, title, summary and action; glass frozen at title border |

[R] This is a continuous illusion, not a geographic claim that THAWLINE literally takes place at the approached region. Do not provide abrupt zoom into a random image. The static reference shows clouds and mountainous horizon; coordinate the horizon axis and forward velocity during transition. Use ambient snow modestly after arrival.

## 5. SB04 — The Frozen Journey (180vh)
Use the newly generated dedicated sheet, full rover remains within same valley, same wheel count/model, lighting and tracks across keyframes. Keep one route curve (start center-left, bend gently right toward canyon).
| p | Camera, vehicle and environment | Glass & UI |
|---:|---|---|
| 0 | THAWLINE stable pose; rover resting in distance | Title and action visible |
| .2 | Rover drives deeper into canyon; camera arcs from front/side opening toward rear three-quarter, mild rise | Text gone by this point; tracks start behind wheels; glass follows right ice edge |
| .4 | Close low rear three-quarter tracking, subject fills ~45% frame height, relative distance decreases | Ice light reflects off same body; displaced snow; no type |
| .6 | Side-tracking camera arcs smoothly around rover, maintain forward heading and approximate speed | Distinct profile composition, suspension and wheel rotation |
| .8 | Camera follows alongside toward illuminated right-hand crystal, rover moves toward left edge | Crystal grows to ~45–60% frame, cobalt facets |
| 1 | Camera peels away toward crystal; vehicle recedes on established route | Crystal fills most screen; snow haze; no project title or AI elements |

[P] Rover trajectory parameterized by distance along route; wheel spin derives from covered distance and wheel radius; snow trail derives from prior traveled distance, clears coherently when scrubbing backward. Camera target blends from rover to crystal over .65–1.0. No artificial scene cut between rear and side angles. The original image has a big front-to-rear change between first two frames; synthesize a continuous arc with occlusion-free clearance, test reverse.

## 6. SB05 — From Ice to Intelligence (120vh)
[V] The generated sheet duplicates THAWLINE arrival/drive in frames 1 and 2. Use SB04 for that footage. Begin SB05 with the crystal-filling shot (matching SB04 final and SB05 frame 3). Preserve camera travel direction and crystal highlight position. Do not replay the rover departure.
| p | Camera & environment | Glass & UI |
|---:|---|---|
| 0 | Crystal close-up, rover distant if visible | Frozen glass; no old title |
| .2 | Macro push inside translucent ice; wheel/snow edge disappears | Ice fracture detail and distortion |
| .4 | Blue signal moves through branching cracks; background darkens | Local liquefaction and tiny nodes |
| .6 | Travel along luminous network branch; environment fully dark | Cracks transform into connected glass neural strands |
| .8 | Pull back into broader neural structure, room around text left | 03 / LLM appears in masks |
| 1 | Match V3/approved AI view, subject right; black field | Full LLM ORCHESTRATOR and action, network pulse at rest |

## 7. SB06 — Artificial to Organic (200vh)
[V] Sheet actually uses a refractive node as portal to floating islands. Use this observed approach rather than the earlier tree-root/tree-canopy route.
| p | Camera & environment | Glass & UI |
|---:|---|---|
| 0 | AI settled pose | Title/action visible, ambient node signals |
| .2 | Follow single luminous branch toward node, shallow depth | Text clears; network stretches into optical ribbon |
| .4 | Approach node with fantasy world visible inside sphere | Rim refracts islands, reflection continuity hides world handoff |
| .6 | Pass through glass aperture into sunlight; follow glass path | Neural structure becomes flowing transparent path |
| .8 | Fly between islands, near bridge and waterfall, parallax | 04 number begins to emerge |
| 1 | V3 final Verdant scene with castle and green cliffs, stable framing | Full title and Explore action; ribbons connect islands |

Keep identifiable island/castle/bridge landmarks; avoid random changes in geography across sequence. Sky and greens retain natural coloration.

## 8. SB07 — Worlds Within a Droplet (200vh)
| p | Camera & environment | Glass & UI |
|---:|---|---|
| 0 | Verdant resting view | Full title/action |
| .2 | Track along glass ribbon toward castle waterfall | UI leaves; glass stretches with forward travel |
| .4 | Approach waterfall, foreground mist/water occupies frame | Isolate suspended droplets; continuity via bright water |
| .6 | Enter refractive droplet; scenery replaced by dark particle environment | Droplets separate and carry tiny optical forms |
| .8 | Pull back into Lab, particles resolve as independent experiment preview | THE LAB heading and partial subheading emerge |
| 1 | Lab entry layout, asymmetric preview gallery | Full heading, Surprise Me and first exhibits; all eight reachable as scroll continues |

The reference shows first two exhibits only. Keep the V3 eight-exhibit collection in scope. No automatic experiment launch.

## 9. SB08 — Lab interaction (event-based)
Stable Lab viewport shows the active pair or gallery portion. The lab opens one experiment inside the same page; use 03 for behavior and timing. Storyboard frames: (0) gallery, (.2) pointer attracts Particle Universe, (.4) focused preview expands, (.6) fullscreen particle field plus reset/close, (.8) gravitational vortex interaction, (1) return to identical gallery position. These are interaction states, not global scroll keys. Never let touch gestures spill into the background timeline while experiment has focus.

## 10. SB09 — Digital Fingerprint (150vh)
| p | Camera & environment | Glass & UI |
|---:|---|---|
| 0 | Lab gallery end | All experiment overlays closed; exit initial gallery |
| .2 | Gradual push toward central particle focus | Exhibit visuals dissolve to particles, text clears |
| .4 | Orbit close to suspended liquid strands | Particles merge into fingerprint curves |
| .6 | Crossfade studio lighting to white, pull camera back | Fingerprint recognizable; realistic caustic-like highlights |
| .8 | Settle asymmetrically, fingerprint left ~45% width | About heading begins revealing right |
| 1 | V3 About pose, white reading zone | CURIOSITY IS MY DEFAULT STATE. and biography readable |

Do not animate actual previously stored experiment state into the fingerprint. Decorative transition particles can represent it independently.

## 11. SB10 — Adaptive Capabilities (split)
**About to Capabilities — 120vh**
| p | Choreography |
|---:|---|
| 0 | About stable, fingerprint fully formed |
| .2 | Text moves out after reading zone, camera pulls back slightly |
| .4 | Fingerprint opens from right-hand ends, strands stretch horizontally |
| .6 | Seven horizontal strands settle as dividers, white field |
| .8 | Titles reveal in order, right preview aperture emerges |
| 1 | All capabilities accessible and selected preview stable |

**Capabilities to Contact — 150vh**
| p | Choreography |
|---:|---|
| 0 | Stable capabilities, one preview active |
| .2 | Clear hover state, capability text fades/translates out |
| .4 | Dividers detach into parallel flowing glass strands |
| .6 | Background darkens; strands converge into a loop |
| .8 | Hero-style sculpture assembles with opposite light contrast; closing text enters |
| 1 | Contact pose, original recognizable optical loop around white words, cobalt punctuation; genuine contact controls visible |

SB10 frame 4 is a hover example (Game Development), not a compulsory animation or selection. Leave readable stable zones around both halves.

## 12. SB11–15 — Event and mobile references
- SB11: liquid project card lifecycle, exact normalized states in 03. Opening/cancel/closing cannot advance S.
- SB12: Overview, Engineering, Gallery, expanded media, THAWLINE material adaptation and restoration. Moving to another project inside a panel is optional; default close restores the opener, even if content switches in the panel.
- SB13: default pointer, optical lens, surface attraction, ripple, drag, release. Use local deformation, never move the whole world camera in response to small pointer motion.
- SB14: Contact, Copy Email interaction, genuine confirmation, Back to Top, portal, settled hero. Back to Top is an explicit action. Map p=0 current contact, .2 ramp glass motion, .4 approach optical aperture, .6 white seam, .8 hero type restores, 1 stable S=0. Cancel on user scroll/nav and resolve to accessible state.
- SB15: responsive composition, six representative mobile examples. It does not omit the other project, About or Capabilities sections. 04 governs all mobile states.

## 13. Timeline acceptance
Record progress-key screenshots in both directions at six normalized keys per bridge. Verify adjacent end/start pose agreement; compare horizon, camera direction, silhouette and type alignment. In each stable zone, wait 10s, activate action, close, then continue. Reverse each bridge from mid-flight. Jump via nav to each anchor and reload. Resize at a transition and confirm same semantic scene/progress. Seek rapidly across multiple bridges and ensure destination is correct without stale UI. All timings, framing, and distances remain adjustable proposals until prototyping.
