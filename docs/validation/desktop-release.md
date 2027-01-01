# Liquid Continuum · Desktop release and SEO

## A. Executive summary

**Ready for desktop owner review.** All five destinations deliver their content in the first HTML response. Visitors can read the projects even when scripting or graphics are unavailable. The approved cinematic presentation, artwork and project tabs remain in place.

| Decision | Verdict | Evidence |
| --- | --- | --- |
| Desktop engineering | **CONDITIONAL** | Functional and endurance checks passed. Cold-start latency needs live verification. |
| SEO implementation | **PASS** | Verified five HTML responses and both domain configurations locally. |
| Deployment preparation | **PASS** | Static output and the [host checklist](deployment-checklist.md) are ready for handover. |
| Public release | **NOT YET VERIFIED** | No approved production domain, host or live checks. |

Open `.cache/desktop-release/index.html` locally for the compact review. The images and raw measurements stay outside Git.

## B. SEO implementation

| Route | Page | Sharing image under `/brand/` |
| --- | --- | --- |
| `/` | Bhunesh Sharma — Creative Developer & Game Developer | `liquid-continuum.png` |
| `/projects/earth-os` | EARTH//OS | `earth.jpg` |
| `/projects/thawline` | THAWLINE | `thawline.jpg` |
| `/projects/llm-orchestrator` | LLM Orchestrator | `orchestrator.jpg` |
| `/projects/chronicles-of-verdant-skies` | Chronicles of Verdant Skies | `verdant.jpg` |

The homepage retains its title, icon family and share art. Its exact description is “Bhunesh Sharma builds interactive websites, browser games, AI experiments and real-time 3D. Open to freelance work, internships and collaborations.”

Verified unique titles and descriptions, author, theme, UTF-8, viewport, local icons, Open Graph, X large cards and parsed JSON-LD. The homepage describes a ProfilePage, Person and WebSite. Each project is a CreativeWork by the same person with India and only the four approved profiles. No new claims, review ratings or repository destinations were introduced.

With `SITE_URL` unset, the preview allows crawlers to read `noindex, follow` and omits domain-dependent fields and sitemap. A separate **in-memory build with writing disabled** exercised the configured path. The five self-canonicals matched Open Graph URLs, JSON-LD and the five absolute sitemap entries. Both card formats referenced the correct image and alt text. Robots named the sitemap. No test origin was written to production artifacts. Set the confirmed HTTPS origin **before building** for launch.

## C. Project pages

Vite resolves a single editorial template and emits four static directory indexes. The same approved JSON provides the dialogs, summaries, engineering chapters, galleries, captions and alternative text. Explore still opens the liquid panel. Its Overview links to the full document, which links back to the matching scene, the next project and Contact. No project page requested JavaScript or homepage scene code.

All four distinct **1200 × 630** JPEGs were typeset over existing concept plates. The original homepage PNG also decoded at 1200 × 630. Recreate the JPEGs with `node scripts/project-cards.mjs` if their source plates change. Historical Earth data, THAWLINE’s illustrated rover, the orchestration design study and fantasy world-building retain their scope statements. No verified external project links were available.

## D. Fallback

Verified script-free reading, WebGL2 unavailable, a blocked Earth texture, context loss and restoration, and reduced motion. The static flow provides identity, introduction, About, seven capabilities, artwork, four summaries and links, direct email and approved profiles. Without scripting the Lab lists its exhibits, while interactive experiments, animation, dialogs, retry and clipboard controls require JavaScript. The email link depends on a configured mail handler.

## E. Local performance

Acer Aspire AG14-71M, Core Ultra 5 125H, 16 GB class (15.58 GiB reported), Windows 11 Home build 26200, Intel Graphics driver 32.0.101.8331. Headless Chrome 159.0.8154.113 used hardware-accelerated ANGLE D3D11 on Intel, 1366 × 768, DPR 1, automatic quality. Local Vite production preview, no applied CPU or network throttling.

- **Startup delivery.** Comparing fresh visits 3.9 s after cinematic readiness, 32 resource/navigation entries and 2,001,025 bytes became 20 and 1,338,681 bytes. This saves 662,344 bytes (33.1%). Eight Lab thumbnails, the capability preview, two surprise textures and a decorative background moved out of that window. Hero fonts, studio lighting and adjacent orbit still load. JS transfer went from 204,985 to 205,428 bytes, with 738,324 bytes decoded after the change.
- **Asset review.** Orbit imagery totaled about 745 kB. Rapier remains a 3.41 MB on-demand chunk (1.30 MB gzip) and the build warns about chunk size. The largest study WebP was 756 kB. Gallery images reserve dimensions and load lazily. Lead art loads at high priority. No byte-identical duplicate output files or development source maps, reference videos or review materials appeared in the build. No artwork was recompressed to chase a score.
- **Motion.** Before the panel fix, a 42 s forward and reverse sweep with a previously visited homepage of all 18 segments sampled 2,488 animation-frame intervals at full buffer size. Median 16.7 ms (59.9 FPS), p95 17.0 ms. Three forward intervals exceeded 50 ms, two at 66.7 ms and one at 217.1 ms approaching Contact. Reverse peaked at 33.3 ms. On the final build, a **fresh** 21 s forward sweep of all 18 segments yielded 1,078 intervals, **56.8 median FPS and 18.4 ms p95**. Eight intervals exceeded 50 ms. The four longest were 488 ms approaching the Lab, 548 ms leaving it, 435 ms near Capabilities and 265 ms approaching Contact. These browser callback samples used different cache histories. They do not isolate a change in frame rate due to the fix.

The first cold Explore click took 760 ms in the instrumented run. A separate WebGL trace found a 431 ms synchronous program log query inside the first panel draw. The desktop renderer now starts linking the existing panel program when it prepares the adjacent scene on drivers supporting parallel shader compilation. It adds no hidden draw or new scene readiness condition. Afterward the trace showed no long program query at the click. The equivalent cold click took **128 ms**, and the first switch to Gallery became the slowest action.

| Final homepage sample | LCP | CLS | Slowest interaction | Blocking time |
| --- | ---: | ---: | ---: | ---: |
| Fresh browser context | 3,620 ms | 0 | 336 ms | 467 ms |
| Return to hero in the same context | 2,136 ms | 0 | 144 ms | 41 ms |

The cold run exceeds the LCP and interaction targets. The first GPU frame arrived around 1.4 s. The introductory paragraph appeared near the end of the authored reveal and was the final LCP candidate. A further graphics-program wait occurred during the reveal. The Gallery interaction spent under 5 ms queued and processing its pointer event. Most delay preceded the next paint as the full plate and filmstrip appeared. An isolated asynchronous image decoding trial still exceeded 200 ms, so the artwork and timing remain unchanged. Earlier cold runs varied from 3.53 to 4.23 s LCP. The warm result used a new navigation to the hero, avoiding reload restoration to a scrolled scene.

Standalone pages in a shared browsing session showed 120–168 ms LCP, zero measured shifts, zero initial JS and 24–40 ms navigation interactions. These visits had mixed cache states, including previously opened Earth artwork.

Field targets are LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the **75th percentile of real visits**. The interaction column records the longest grouped Event Timing duration from the scripted inputs, a local candidate only. Blocking time sums long-task excess over 50 ms from FCP through five seconds, a separate bounded diagnostic. No field INP, public Core Web Vitals pass or search ranking is established.

## F. Consolidated validation

| Check | Result |
| --- | --- |
| `npm.cmd run build` | Passed, including strict `tsc --noEmit`. Prettier checked changed TS, CSS, HTML and MJS. No lint script is configured. |
| Vitest | 16/16 passed in `contracts`, `motion`, `score` and `site`. Mixed mobile files excluded. |
| Playwright desktop suite¹ | Initial 20/21. A decorative arrow changed the accessible name of Gallery. Hid the arrow from assistive technology, rebuilt and reran `projects.spec.ts` with 7/7 passing. All 21 distinct cases covered across both runs. |
| Delivery | All five HTTP 200 bodies matched the emitted files. Verified 58 distinct internal destinations including images, assets and links. Direct visits, reloads, Back, Forward, keyboard return and query-preserving 308 redirects passed. Unknown paths and the unchanged lightweight error page returned HTTP 404 with noindex. |
| Desktop browsers | Chrome at 1366 × 768 plus existing 960 × 600 tests. Targeted 1280 × 720, 1920 × 1080, 2560 × 1440 and 3440 × 1440 checks passed. Edge 159.0.4402.78 at 1366 × 768 passed the navigation, panel link, project layout and 404 checks on Intel D3D11. Firefox and WebKit were unavailable. No Safari claim. |
| Interaction | All four panels opened, changed tabs, expanded artwork and restored focus, scroll and camera. Wheel reversal, rapid seeks, delayed scene delivery, all eight Lab interactions and resets, capabilities and final return passed. Inspected selected frames during real scroll playback from the awakening through orbit, ice, neural and portal transitions, the waterfall, Lab, About and Capabilities. |
| Accessibility | Heading, landmark, alternative text, focus, dialog, keyboard, reduced-motion and fallback checks passed. Axe reported no serious or critical findings on the tested static flow, dialogs and standalone pages. This is partial coverage. |

¹ Ran `npm.cmd run browser -- --grep-invert 'portrait|mobile|responsive layouts'`, then `npm.cmd run browser -- projects.spec.ts --timeout 30000`. Unit command was `node node_modules/vitest/vitest.mjs run tests/unit/contracts.test.ts tests/unit/score.test.ts tests/unit/motion.test.ts tests/unit/site.test.ts`.

The approved address `bhuvanesh8887@gmail.com`, draft subject, decoded line breaks, body, mailto links and four profile URLs matched. A controlled clipboard substitute verified the exact string, confirmation only after successful resolution and manual selection on denial. The system clipboard was left intact. No email was sent and no mail client or external account was opened. Prior checks matched GitHub and Instagram. LinkedIn and X remain independently unverified.

**Stability.** A 606-second production session at `7ed9d2d` completed 15 cycles, 46 checkpoints, all 18 segments in both directions on every cycle, four panels, gallery expansion, another project tab and history, all eight Labs, Contact and return. No browser or renderer errors, stuck overlays or lost controls were observed. At each return the renderer reported 9 geometries and 6 textures. The sampled JS heap on return ranged from 10.7 to 25.9 MiB and finished at 16.2 MiB. No sustained growth was apparent. This does not measure total native or GPU memory. After changing panel preparation, `npm.cmd run browser -- desktop.spec.ts motion.spec.ts site.spec.ts:200 site.spec.ts:344` passed all six affected regression cases, including camera restoration, interruption, delayed assets, context loss and reduced motion.

## G. Remaining blockers and limits

- No unresolved functional blocker was found in the authorized desktop scope.
- Desktop limitations include cold startup and first interaction variability, occasional frame stalls, limited browser coverage, the simulated clipboard and outstanding profile and mail-handler checks.
- Deployment requires an owner-selected host and domain, HTTPS, redirects, a build with the approved origin and live checks of 404s, assets, crawlability, card previews and real-user timing. Follow the [deployment checklist](deployment-checklist.md). No accounts, indexing requests, analytics or tracking were configured.
- Mobile development and testing were explicitly excluded. Mobile performance, usability and indexing remain unverified.

## H. Repository state

The approved `1967dcb` checkpoint on `feat/liquid-continuum` advanced to `7ed9d2d` for the pages and `93834cd3660caba2cf6c1bee33df408b006aaf16` for the first-click correction. Changes cover Vite routing, `scripts/site.ts`, project template and styles, the shared study catalog and dialogs, `src/identity.json`, HTML fallback, image timing, four share assets and scoped tests. [Continuation state](../STATE.md) and the deployment checklist accompany this report. The owner's pre-existing unstaged `public/NOTICE.txt` remains separate. The local review records the final documentation commit and remote verification after push. No history rewrite, main merge or public deployment.
