# Liquid Continuum

An interactive portfolio for BHUNESH SHARMA. This is a private review build. See [continuation and open checks](docs/STATE.md).

Use Node 24.22.3 and npm 11.19.1. From the checkout root run `sh scripts/setup.sh` to install the lockfile, regenerate the models and build. The checked-in models also support `npm ci && npm run dev` without regeneration. Run `npm run preview -- --host 127.0.0.1 --port 4174` to serve dist locally. For the standalone dist archive use any ordinary static server at its root. Direct file URLs cannot load the modules.

Open Display to switch graphics, pause motion or jump to any project. On small screens use the menu at the upper right. Use the arrow keys and Enter on a focused Lab surface. The settings respect the system motion preference.

- `npm run typecheck`, `npm test`, `npm run assets`, `npm run build`, `npm run browser`. Set CHROMIUM_PATH if Chromium is outside /usr/bin and Playwright's bundled Chromium is unavailable.
- See [validation](docs/validation/README.md) for diagnostic mode, screenshots, measurements and the private-device workflow.
- See [asset sources](docs/ASSETS.md) and [implementation decisions](docs/decisions/implementation.md). No genuine project media or verified contact routes were supplied.
