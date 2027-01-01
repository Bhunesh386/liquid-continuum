# Deployment handover

The desktop build is for owner review. No host or production hostname has been selected.

## Prepared here

- [x] Five static documents with real project links, local styles, icons, social art, JSON-LD and a separate noindex error page. The desktop report lists the [routes and evidence](desktop-release.md).
- [x] The build validates one `SITE_URL`. With it unset, all five intended pages say `noindex, follow`. Canonicals, absolute site and sharing URLs, sitemap and robots sitemap line are omitted. The crawler can read the noindex directive. Keep private previews access-controlled.
- [x] The preview serves extensionless project URLs and redirects their slash and index-file variants. It responds to missing pages with HTTP 404. The host must reproduce this behavior.

## Owner and host decisions before launch

- [ ] Choose a static host and confirm the canonical hostname with the owner, including www preference. Require HTTPS. Redirect HTTP and alternate hostnames permanently to the chosen origin, preserving paths and query strings.
- [ ] In a fresh build environment, set `SITE_URL` to the approved bare HTTPS origin. No subpath, port, query, credentials or fragment. Use a clean checkout with the locked dependencies. In Windows PowerShell the future release operator can run

  ```powershell
  $env:SITE_URL = Read-Host 'Confirmed public HTTPS origin'
  npm.cmd ci
  npm.cmd run build
  ```

- [ ] Publish only `dist/` at the root after separate authorization. Serve `/` from `index.html`. Internally map each listed `/projects/<slug>` to its `index.html` without an extra redirect. Permanently redirect explicit `/index.html`, project trailing slashes and project index files to their canonical URLs. Avoid redirect loops caused by automatic directory redirects.
- [ ] Serve `404.html` with status **404** on missing routes. Keep the error page noindex. Disable any catch-all homepage rewrite. Translate `public/_headers` for the selected host, including security and cache rules. Revalidate HTML, unhashed artwork and data when changed. Enable transfer compression and use immutable caching only for fingerprinted assets.
- [ ] Confirm all five pages on a fresh direct visit and reload. Check real response statuses, redirects and home links. Verify fonts, CSS, JS modules, GLBs, textures, WebP images, manifest, icons, sharing images and the license notice. Check the host’s content policy allows the renderer and Lab physics. Check the email draft, clipboard permission and owner-supplied profile destinations in a normal desktop browser.

## Live checks after an authorized launch

- [ ] Inspect raw HTML, headers and the rendered pages. Confirm one self-canonical per route, matching HTTPS Open Graph and structured data URLs, correct titles, descriptions, accessible images, working X and Open Graph large cards and no accidental host-level noindex, nofollow or crawl restrictions. Check five real share previews on LinkedIn, X and messaging platforms.
- [ ] Confirm `/robots.txt` names the HTTPS sitemap and allows intended crawls. Fetch and parse `/sitemap.xml`. Require precisely the five public canonical URLs, all returning 200. Recheck unknown routes and error-page exclusion.
- [ ] Verify ownership in Google Search Console and Bing Webmaster Tools. Submit the production sitemap, inspect the homepage and all four project URLs, request indexing where appropriate, then monitor indexing, crawl errors and field Core Web Vitals. Review real-user p75 LCP, INP and CLS separately. Search placement is never guaranteed.
- [ ] Decide whether any privacy-conscious analytics are justified. Get explicit approval before adding any tracking. No analytics were installed.
- [ ] With the owner’s authorization, add the final URL to the GitHub profile website and applicable profile README, LinkedIn contact details and Featured, approved Instagram and X profiles, relevant project READMEs and repository website fields, owner-controlled published games where applicable and freelance proposals. Verify each destination first.
- [ ] Schedule separate mobile work only when authorized. Desktop results do not establish mobile usability or search visibility.
