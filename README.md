# Boston Express – Public Transportation Tracker (Group E)

Client Programming (ISTE 340) · RIT Kosovo · Instructor: Assoc. Prof. Dr. Ermir Rogova

A scroll-driven train journey through a storybook meadow. Every station along the track hosts one part of a live MBTA (Boston) transit tracker.

## Run it
Open `index.html` in a browser, or run a local server in this folder (VS Code "Live Server" works).

## Host it on GitHub Pages
1. Create a public GitHub repository and upload every file in this folder (keep the `css`, `js` and `.github` folders).
2. Add the MBTA key as a repository secret named `MBTA_API_KEY`, then go to Settings → Pages → Source → GitHub Actions. Every push to `main` deploys the site automatically.
3. After about a minute the site is live at `https://<username>.github.io/<repo>/`.

## API key (kept in GitHub Secrets)
The MBTA key is not stored in the code. `js/config.js` in the repository contains an empty key, so the app runs in open mode (20 requests per minute) when opened locally.
The real key is saved as a repository secret named `MBTA_API_KEY` (Settings → Secrets and variables → Actions). When code is pushed to `main`, the workflow in `.github/workflows/deploy.yml` writes the key into `js/config.js` and publishes the site to GitHub Pages, so the key is no longer stored in the code.
Because this is a browser-only app, the published page still sends the key with each request. The key is therefore also restricted to our GitHub Pages domain in the MBTA portal (Allowed Domains), so it cannot be used from other sites.

## Who did what
| Member | Files | Part |
|---|---|---|
| Artesa Qela | `js/journey.js`, `js/alerts.js`, page head, track and train, alerts section | SVG track, scroll-driven train, reduced motion, colour-coded service alerts |
| Orsiola Salihu | `js/config.js`, `js/routes.js`, `.github/workflows/deploy.yml`, navbar, footer | `fetch()` helper, error messages, route list, filters, search, route details, deploy workflow |
| Donat Bojaj | `js/stops.js`, stops section, card and button styles | Stop list (collapsible), live predictions, delays, direction filter, sorting |
| Fabian Berisha | `js/map.js`, train-window section, map section, ticket | Leaflet map, vehicle markers, vehicle table, auto-refresh, journey ticket |
| Abdelaziz Dabab | `js/favorites.js`, `js/stations.js`, hero, scenery, page colours | Favorites in localStorage, station reveal, click-to-scroll, steam, parallax scenery |

## Requirement checklist
- `fetch()` with JSON parsing: `mbtaGet()` in `routes.js`, used by every module
- Routes (numbers, names, directions), stops for a route, vehicle positions, service alerts
- Navbar, search/selection, cards and lists, footer with group info, colour-coded route labels, collapsible stop panels, Leaflet map
- Filters (route type, inbound/outbound, alert severity), sorting (stop order, next arrival, biggest delay), favorites (localStorage)
- Error handling: invalid route search, no predictions, no vehicles, network/API failures and rate limit (HTTP 429), each with a Retry button
- Responsive: phones (track runs down a narrow lane at the left), tablets, desktops