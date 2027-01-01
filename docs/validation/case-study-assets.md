# Desktop visual asset manifest

Each row describes one source file in the order it appears in Gallery. A placement counts one appearance in a tab. Thumbnails and enlarged views reuse the same file and count once within Gallery.

## Creation methods and limits

- **Concept artwork** — Original image generation, exported to WebP. An imagined scene. No standalone screenshot or scientific data.

- **Portfolio render** — Chrome WebGL capture of Liquid Continuum with interface hidden. Shows only the portfolio scene.

- **Concept diagram** — Scripted SVG. Illustrative coordinates, paths and examples describe principles or design questions.

- **Reported checkpoint** — Scripted SVG from the owner’s historical THAWLINE counts. No new standalone results.

- **Shader study** — Scripted SVG of the two symmetric terms in impulse() in src/scenes/neural.ts at zero thaw. Illustrates light intensity only.

- **Portfolio study** — Scripted SVG interpreting src/scenes/islands.ts. Composition and rendering studies apply to the portfolio alone.

Rebuild the vector illustrations with **node scripts/study-figures.mjs**. Refresh this inventory with **node scripts/study-manifest.mjs**. The four portfolio stills use seekShot with clock 1.45 at 1920 × 1080. Their segment and progress are eclipse (1, 0.53), breach (5, 0.867), filaments (6, 0.726) and mill (9, 0.35).

## EARTH//OS

[Content and metadata](../../src/ui/studies/earth.json) · 8 files · Overview 3 · Engineering 5 · Gallery 8 · 16 placements

| File | Tabs | Type | Purpose | Caption | Alternative text |
| --- | --- | --- | --- | --- | --- |
| [estuary.webp](../../public/studies/earth/estuary.webp) | Overview, Gallery | Concept artwork | River signature | Follow the sediment out to sea to see how much context a single coordinate leaves out. | Aerial study of branching river channels through a sand delta into dark coastal water. |
| [limb.webp](../../public/studies/earth/limb.webp) | Overview, Gallery | Concept artwork | First light | Earth’s bright limb makes the scale of the atmosphere tangible. | A sliver of sunlight over a curved Earth with cloud banks and lights on the night side. |
| [fault.webp](../../public/studies/earth/fault.webp) | Overview, Gallery | Concept artwork | A seam in the coast | An imagined relief model brings a few locations down to the scale of a tabletop. | Three blue markers above a cutaway model of mountains, rock strata and ocean. |
| [eclipse.webp](../../public/studies/earth/eclipse.webp) | Engineering, Gallery | Portfolio render | The orbital aperture | A glass fold frames the globe during the portfolio’s descent from the opening sculpture. | Sunlit Earth framed by a close silver glass loop against black space. |
| [fix.svg](../../public/studies/earth/fix.svg) | Engineering, Gallery | Concept diagram | A geographic fix | A parallel crosses a meridian at 20° N, 30° E. | A tilted wire globe with one parallel and one meridian highlighted at their crossing. |
| [layers.svg](../../public/studies/earth/layers.svg) | Engineering, Gallery | Concept diagram | Anatomy of a view | Separate the base image, event locations and the selected record. | Three exploded map layers with a common selected point and a registration line. |
| [replay.svg](../../public/studies/earth/replay.svg) | Engineering, Gallery | Concept diagram | Time window | Move the boundary through an illustrative sequence of events. | Two time windows on the same illustrative event sequence, one showing a longer history. |
| [outputs.svg](../../public/studies/earth/outputs.svg) | Engineering, Gallery | Concept diagram | Two ways out | A saved position and a fixed image preserve different parts of a view. | A globe connects to a geographic view link and a rectangular PNG print. |

## THAWLINE

[Content and metadata](../../src/ui/studies/thawline.json) · 8 files · Overview 3 · Engineering 5 · Gallery 8 · 16 placements

| File | Tabs | Type | Purpose | Caption | Alternative text |
| --- | --- | --- | --- | --- | --- |
| [relic.webp](../../public/studies/thawline/relic.webp) | Overview, Gallery | Concept artwork | The load | A taut line makes a small object feel heavy. This is one imagined form for a relic. | A frosted metal relic half set into cracked ice with a cable drawn tight. |
| [traverse.webp](../../public/studies/thawline/traverse.webp) | Overview, Gallery | Concept artwork | Into the cut | The height of the ice gives the vehicle its scale. | A white four-wheeled rover pushes snow aside between walls of fractured blue ice. |
| [tracks.webp](../../public/studies/thawline/tracks.webp) | Overview, Gallery | Concept artwork | Read the bend | A detour around the crevasse becomes clear from above. | Tyre tracks bend around a blue crevasse seen from directly overhead. |
| [breach.webp](../../public/studies/thawline/breach.webp) | Engineering, Gallery | Portfolio render | Past the crystal | A frame from the portfolio’s tracking shot places the lens beside the ice wall. | Rear of the portfolio rover disappearing past a sharply lit fractured ice formation. |
| [seeds.svg](../../public/studies/thawline/seeds.svg) | Engineering, Gallery | Concept diagram | Repeatable terrain | Two seeds, three maps. The first pair share a ridge line. | Three contour studies, the first two identical and the third generated from another seed. |
| [tether.svg](../../public/studies/thawline/tether.svg) | Engineering, Gallery | Concept diagram | Inside the turn | Compare the leading route with the shorter line to the relic. | Plan view of a route around a rock with the trailing tether crossing the inside corner. |
| [trace.svg](../../public/studies/thawline/trace.svg) | Engineering, Gallery | Concept diagram | Replay comparison | The first difference is more useful than the final distance. | Two example replay paths coincide up to a marked checkpoint, then separate. |
| [checks.svg](../../public/studies/thawline/checks.svg) | Engineering, Gallery | Reported checkpoint | Checkpoint ledger | Four distinct counts from the reported development checkpoint. | 6,365 generated map checks, 110 deterministic replay traces, 70 passing unit tests and 24 passing Chrome tests. |

## LLM Orchestrator

[Content and metadata](../../src/ui/studies/orchestrator.json) · 8 files · Overview 3 · Engineering 5 · Gallery 8 · 16 placements

| File | Tabs | Type | Purpose | Caption | Alternative text |
| --- | --- | --- | --- | --- | --- |
| [coupling.webp](../../public/studies/orchestrator/coupling.webp) | Overview, Gallery | Concept artwork | The handoff | A pulse crosses the smallest visible gap in the study. | A sharp cobalt point of light between two curved optical faces. |
| [confluence.webp](../../public/studies/orchestrator/confluence.webp) | Overview, Gallery | Concept artwork | Common thread | One fold holds the incoming strands together before they separate. | Clear fibres gather into a wide glass loop, then separate into polished branches on a black surface. |
| [chamber.webp](../../public/studies/orchestrator/chamber.webp) | Overview, Gallery | Concept artwork | Read across the layers | From one angle the lines align. A step to the side reveals the separation. | A series of upright glass plates carry fine blue and silver paths through black space. |
| [filaments.webp](../../public/studies/orchestrator/filaments.webp) | Engineering, Gallery | Portfolio render | Inside the arbor | The portfolio camera passes close to the branching geometry. | A silver glass strand divides into fine curved branches with points of blue light. |
| [handoff.svg](../../public/studies/orchestrator/handoff.svg) | Engineering, Gallery | Concept diagram | The review packet | Keep source material distinct from the draft under review. | Three paths labelled question, source and draft meet at a review boundary. |
| [absence.svg](../../public/studies/orchestrator/absence.svg) | Engineering, Gallery | Concept diagram | The missing source | The same draft supports different questions depending on the evidence available. | A draft alone supports a wording check. A draft paired with a source supports a claim check. |
| [uncertainty.svg](../../public/studies/orchestrator/uncertainty.svg) | Engineering, Gallery | Concept diagram | One missing word | An example of how a prediction can turn into a claim. | A hypothetical source predicts output may rise. The draft incorrectly says it rose. |
| [pulse.svg](../../public/studies/orchestrator/pulse.svg) | Engineering, Gallery | Shader study | Anatomy of a pulse | The plotted intensity follows the portfolio shader’s light envelope. | The combined light profile peaks above a wider, symmetric exponential component. |

## Chronicles of Verdant Skies

[Content and metadata](../../src/ui/studies/verdant.json) · 8 files · Overview 3 · Engineering 5 · Gallery 8 · 16 placements

| File | Tabs | Type | Purpose | Caption | Alternative text |
| --- | --- | --- | --- | --- | --- |
| [mist.webp](../../public/studies/verdant/mist.webp) | Overview, Gallery | Concept artwork | Behind the curtain | From below the lip, water hides the distance to the next island. | A waterfall frames a distant windmill and a stone bridge above the clouds. |
| [highwater.webp](../../public/studies/verdant/highwater.webp) | Overview, Gallery | Concept artwork | The high reach | Stonework carries the eye across open sky to the citadel. | An aqueduct approaches a green floating island crowned by steep roofs above a bank of clouds. |
| [arcade.webp](../../public/studies/verdant/arcade.webp) | Overview, Gallery | Concept artwork | Water passage | The long view becomes a pattern of wet stone, fern and shadow. | A shallow water channel runs beneath sunlit arches overlooking a distant floating island. |
| [mill.webp](../../public/studies/verdant/mill.webp) | Engineering, Gallery | Portfolio render | Above the falls | The original portfolio composition places the windmill just beyond the glass turn. | The portfolio’s citadel, arched bridge and windmill stand above a waterfall beside a silver ribbon. |
| [distance.svg](../../public/studies/verdant/distance.svg) | Engineering, Gallery | Portfolio study | Three depth planes | The closest silhouette travels furthest across the frame. | Camera sightlines through three planes containing a tree, a bridge and distant towers. |
| [spans.svg](../../public/studies/verdant/spans.svg) | Engineering, Gallery | Portfolio study | A rhythm of spans | A short elevation studies the repeated openings and a turning sail. | A row of arches leads toward a windmill with the hub and the sail circle marked. |
| [canopy.svg](../../public/studies/verdant/canopy.svg) | Engineering, Gallery | Portfolio study | One surface, many leaves | Changing transforms let a shared plane fill out a canopy. | A single leaf plane branches into a cluster of differently scaled and rotated leaf surfaces. |
| [water.svg](../../public/studies/verdant/water.svg) | Engineering, Gallery | Portfolio study | Layers at the lip | Three overlapping elements keep the waterfall and optical surface distinct. | An exploded section separates falling water, suspended spray and the refracting ribbon. |
