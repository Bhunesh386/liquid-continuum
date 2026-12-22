# 07 — Decision, risk and requirement registers
## Decisions
| ID | Status | Decision / rationale | Validation |
|---|---|---|---|
| D01 | A | Codex Cloud replaces local Codex; no local authoring dependency | G0 |
| D02 | A | Blender-free Sculta-first asset pipeline, procedural alternatives | G0 export/quality/license |
| D03 | A | Local Graphify and Context7 CLI in cloud, no mandatory MCP | G0 query/docs/restart |
| D04 | A | No separate V6.1 research | V7 incorporates changes |
| D05 | P | Vite + strict TS, imperative Three.js WebGL2, semantic DOM | G1, pinned versions G0 |
| D06 | P | Native scroll pure evaluator; GSAP event animation, WAAPI alternative | G1, license review |
| D07 | P | Single renderer, three-slot scene residency, adaptive quality | G1–G4 |
| D08 | P | Coordinated spline/particle/portal continuity; hybrid 2.5D for dense vistas | G1/G2 |
| D09 | P | Native dialog, exclusive Lab host | G1/G3 |
| D10 | P | Lazy Rapier, fallback engine if evidence requires | G3 |
| D11 | P | Static Cloudflare hosting, no mandatory backend | G5 |
| D12 | P | Optional audio/Easter eggs omitted baseline | owner review |

## Open decisions
OD01 exact package versions and licenses; OD02 GSAP licensing preference; OD03 verified project facts, real media and repo/demo URLs; OD04 existing reusable rover/island assets and rights; OD05 final self-hosted fonts and licenses; OD06 contact email, GitHub/LinkedIn, availability and enquiry transport; OD07 custom domain budget; OD08 default quality tier and any 30 FPS exception; OD09 typography fallback acceptance; OD10 Rapier compatibility; OD11 optional audio/Easter eggs; OD12 current laptop specs and physical phone access; OD13 cloud network/persistence/CLI compatibility; OD14 reference transfer into authorized workspace. G0 resolves tool/environment matters; G1 resolves optical/quality; G3 content and physics; G5 hosting/contact/domain. No unverified decision treated as approved.

## Risk register
Probability/impact qualitative proposed, not measured. Owner = engineering unless stated.
| Risk | P/I | Mitigation and trigger | Gate |
|---|---|---|---|
| Sculta export/quality fails | M/H | representative mesh and browser import; procedural fallback, owner review | G0 |
| CLI/network blocked | M/H | verify setup vs task permissions, cache permitted docs, no bypass | G0 |
| Ephemeral cloud state | H/H | pinned setup, commit recipes/evidence, clean restart | G0 |
| GPL/output rights | M/H | license review, isolate build tool, manifest | G0/G5 |
| Glass fill-rate collapse | H/H | half-res transmission, low tier, physical soak | G1 |
| Typography misalignment | H/H | font-ready measurement, cross-browser snapshots, approved crisp fallback | G1 |
| Topology popping | M/H | masked seams, matched pose/exposure, reverse capture | G1/G2 |
| Mobile memory/tab kill | H/H | one context, residency caps, KTX2, dispose | G1/G4 |
| Thermal throttling | H/H | adaptive tier, 15min soak, record thermal state | G1/G4 |
| Scroll/resize drift | M/H | segment mapping, native scroll, deterministic tests | G1 |
| Rover route/track inconsistency | M/M | arc-length pose, analytic wheel/track reveal | G2 |
| Dense world visual mismatch | H/H | foreground 3D + parallax, owner key review | G2 |
| Overlay focus/scroll leak | M/H | native dialog, cancellation/finally, repeated tests | G1/G4 |
| Lab FBO/WASM failure | M/H | capability probe, bounded CPU fallback, cleanup | G3 |
| Accessibility contrast/motion | M/H | semantic flow, scrims, manual AT | G4 |
| Fabricated media/status | M/H | provenance and owner factual verification | G4 |
| Hosting cost/terms change | M/M | verify before release, no paid commitment | G5 |
| Missing physical device | M/H | record actual hardware, conditional verdict, no fake pass | G0/G4 |
| Scope/time growth | H/M | staged gates, no silent feature cuts, owner prioritization | all |

## Traceability
| V6 requirement | V5 authority | V7 implementation | Acceptance |
|---|---|---|---|
| REQ-01 palette | 01 §2 | 01 renderer | M14 |
| REQ-02 semantic text/refraction | 01 §5 | 01 typography | G1/M08 |
| REQ-03 nine-scene native scroll | 01/02/04 | 02 schedule | M01–04 |
| REQ-04 four state layers | 01 §4/03 §1 | 01 state/03 input | M01 |
| REQ-05 awakening | 02 §2 | 02 SB01 | M09 |
| REQ-06 persistent glass | 03 §1 | 01/02 | M01 |
| REQ-07 Earth descent | 02 §3–4 | 02 SB02/03 | G1/G2 |
| REQ-08 rover/ice | 02 §5–6 | 02 SB04/05 | M01/02 |
| REQ-09 neural/verdant/waterfall | 02 §7–8 | 02 SB06/07 | M01/13 |
| REQ-10 internal cards | 03 §2/04 | 03 dialog | M05 |
| REQ-11 eight Labs | 03 §3 | 03 Lab | M06/13 |
| REQ-12 about/capabilities/contact | 02 §10–12/03 §4 | 02/03 | M07/15 |
| REQ-13 portrait/accessibility | 04 §1–2 | 05 | M08–12 |
| REQ-14 performance | 04 §3 | 05 | M13 |
| REQ-15 free-first | V6 §18 | 04 | G5 |
| SB11–13 | 03 §1–2 | 03 | M05/08 |
| SB15 | 04 §1 | 02/05 | M02/10 |

## Source and review limitations
Sources: V5 01_MOTION_DESIGN_SPECIFICATION.md, 02_SCENE_TRANSITION_TIMELINES.md, 03_INTERACTION_AND_GLASS_PHYSICS.md, 04_MOBILE_AND_ACCESSIBILITY_SPECIFICATION.md, 05_VISUAL_REFERENCE_MANIFEST.md (Library); Liquid Continuum Technical Feasibility.docx, especially §§2–8, 10–17, 19–21 and budget/PoC tables; subsequent owner decisions in conversation. V5 exact schedule governs over V6 prose arithmetic; 18 segments, nine stable zones, nine bridges (rover and crystal distinct). V6 local tooling/Blender recommendations superseded, original report not rewritten. Reference images were not independently re-inspected in V7; use V5 manifest. No independent line-by-line verification of V6 external citations, exact current versions, cloud policies or hosting terms. V8 should specifically challenge optical fallback parity, scroll geometry under reflow, resource budgets, Sculta licensing/export, cloud persistence and actual tool compatibility. No tests executed; all gates pending.
