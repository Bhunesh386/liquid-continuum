# Desktop case studies

The four project dialogs now have illustrated Overviews, Engineering chapters and navigable Galleries. The changes stay inside the desktop reading area. The portfolio’s existing glass, opening and closing choreography, scene renderer and scroll controller remain in place.

| Project | Unique files | Overview | Engineering | Gallery | Placements |
| --- | ---: | ---: | ---: | ---: | ---: |
| EARTH//OS | 8 | 3 | 5 | 8 | 16 |
| THAWLINE | 8 | 3 | 5 | 8 | 16 |
| LLM Orchestrator | 8 | 3 | 5 | 8 | 16 |
| Chronicles of Verdant Skies | 8 | 3 | 5 | 8 | 16 |
| **Total** | **32** | **12** | **20** | **32** | **64** |

The [manifest](case-study-assets.md) links each file and records its purpose, method, caption, alternative text and limitations. Each project uses three original concept artworks, four authored SVGs and one new frame from the existing portfolio renderer. All planned illustrations are present. Thumbnail and enlarged views share each gallery entry. Regenerating the diagrams produced identical file hashes.

## Evidence and limits

- EARTH//OS uses the reported Cesium, NASA and USGS checkpoint. Its 245 events are historical. The example location and replay marks are illustrative. Live connectivity was limited and satellite tracking, the ISS view and EONET were pending.
- THAWLINE uses the supplied historical development and validation counts. The rover belongs to the portfolio interpretation. The game was unavailable for a new run.
- LLM Orchestrator uses a hypothetical editorial review to explain information transfer. Its light profile follows the portfolio shader. Provider and routing details remain unverified.
- Verdant Skies covers composition, instancing and water in the portfolio. The standalone game’s implementation and release status remain unverified.

No standalone source or genuine application captures were available. The owner’s brief supplied the project history. The [content files](../../src/ui/studies) distinguish that history from the concept art and portfolio techniques.

## Desktop validation

- Production build and TypeScript passed. Vite retained its existing large-chunk warning for Rapier. Formatting checks passed.
- Five selected Playwright tests passed in desktop Chrome. They covered live camera restoration across all four panels, reduced-motion gallery navigation and focus, interruption during opening, blocked-texture fallback and the existing axe serious/critical scan.
- Reviewed all twelve tabs in production Chrome 159. At 1440 × 900, the reading controls and wheel moved the inner content while the narrative position held. The selected item survived enlargement and Escape. A second Escape restored the opener, scene progress and page scroll for each project. No page or console errors occurred during that pass.
- No study media requests at startup. All 32 files decoded across the four galleries. An intentionally blocked artwork produced descriptive fallback text and the next image remained available.

Open `.cache/case-review/index.html` locally for twelve tab captures, 36 additional reading and enlarged views, the original artwork and source links. All 92 file links resolved. Review media and PNG masters stay local. Mobile, broad performance testing and deployment were outside this work. The next step is owner review.
