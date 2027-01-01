# Personal identity and release handover

Based on the approved case studies at `80baf82` on `feat/liquid-continuum`. Open `.cache/release/index.html` locally for the desktop captures, sharing artwork and actual-size icons. Review files stay outside Git.

## What changed

[Public identity](../../src/identity.json) holds the professional description, India, remote availability, email, profiles and page metadata. The About text connects the JIET B.Tech and independent work to questions behind EARTH//OS and THAWLINE. All seven capability entries now describe the work in the initial HTML. No excluded association was found in the public content. The footer includes the current year and the four approved profiles appear across Contact and the footer.

**Start a Project** opens an editable email draft through the visitor’s mail handler. Nothing is submitted by the site. **Copy Email** waits for the write and selects the visible address on failure. The review recorder focuses the mail link without opening an external application.

GitHub and Instagram returned matching public pages. LinkedIn rejected the automated request and X returned a generic shell. The four rendered destinations and JSON-LD profiles match the owner’s supplied URLs. Check LinkedIn and X in a normal browser before launch. No reliable public repository or demo was established for EARTH//OS, THAWLINE, LLM Orchestrator or Chronicles of Verdant Skies. All four Explore actions remain internal.

## Artwork

| Public file | Format and dimensions |
| --- | --- |
| `brand/favicon.svg` | Scalable BS monogram, 64 × 64 viewBox |
| `favicon.ico` | 16, 32 and 48 px square, 32-bit PNG entries |
| `brand/favicon-16.png`, `brand/favicon-32.png` | 16 and 32 px square |
| `brand/apple-touch-icon.png` | 180 × 180 PNG |
| `brand/icon-192.png`, `brand/icon-512.png` | 192 and 512 px square PNG |
| `brand/liquid-continuum.png` | 1200 × 630 PNG with the portfolio glass and Anton typography |

[Brand generation](../../scripts/branding.mjs) uses the SVG and the portfolio’s own renderer. To regenerate, run a preview on port 4174 after building, then `node scripts/branding.mjs` in a second terminal. Rebuild to copy changed artwork to the output. The icon manifest adds no offline capability.

## Launch configuration

1. Keep `SITE_URL` unset for private builds. The homepage emits `noindex, follow` and omits canonical, social image URLs, site URLs and sitemap. Robots allows crawling so crawlers can read noindex. Use host access controls for confidential previews.
2. After confirming a public domain, set the build environment variable `SITE_URL` to its bare HTTPS origin. Deploy at the domain root. In a fresh PowerShell session, enter the confirmed origin when prompted.

   ```powershell
   $env:SITE_URL = Read-Host 'Confirmed public HTTPS origin'
   npm.cmd run build
   ```

3. Check `dist/index.html` for an indexable homepage, canonical, Open Graph and X large-image fields, absolute PNG URL and ProfilePage JSON-LD with Person and WebSite. Check `dist/robots.txt` and the single homepage in `dist/sitemap.xml`. The case studies remain dynamic dialogs. The initial document includes project headings, introductions and no-script summaries. Full tab contents have no separate public routes.
4. Configure the chosen host to serve `dist/404.html` in place for missing paths with HTTP 404. Disable any catch-all homepage rewrite. Preserve existing asset paths and security headers. Confirm the live homepage returns 200, an unknown nested path returns 404 and the noindex directive survives. The lightweight error page uses the existing glass still, a CSS drift with reduced-motion support and a normal home link.
5. Validate actual link previews, public access to the PNG, the configured email client, and the remaining profile checks. Verify domain ownership before any Search Console submission. Mobile review remains deferred. No host or domain was selected, no deployment was made and no search engine was contacted for indexing.

## Local validation

- Production build including TypeScript and formatting checks passed. Vite retained the large Rapier bundle warning. Chrome logged an existing shader compiler warning for `f_crystal` in development. The production review recorded no runtime errors.
- Four targeted unit tests passed, covering confirmation and the URL, structured metadata and sitemap generators. The domain-enabled case used an in-memory test fixture only.
- Nine targeted desktop Playwright tests passed in Chrome 159. They covered keyboard navigation, return motion, both project-card modes, capabilities, the existing axe scan, email, profile metadata and missing pages. Clipboard tests used controlled delayed success and denial. The draft URL was decoded without sending mail or invoking a desktop mail client.
- Reviewed the three updated sections and the returning hero at 1440 × 900. Checked About and Contact at 1280 × 720 and 960 × 600. Chrome decoded every icon and the share image. All ten local review links opened.
- Production preview returned 200 for `/` and `/index.html`, and 404 for `/unknown`, `/work/unknown/?q=1`, `/missing.html` and `/404.html`. Verified keyboard return, reduced motion and return with the artwork blocked. The separate 404 axe check found no serious or critical violations. These results apply to local serving only.
