# Boston Express – Public Transportation Tracker (Group E)

Client Programming (ISTE 340) · RIT Kosovo · Instructor: Assoc. Prof. Dr. Ermir Rogova

A scroll-driven train journey through a storybook meadow. Every station along the track hosts one part of a live MBTA (Boston) transit tracker.

## Run it
Open `index.html` in a browser, or run a local server in this folder (VS Code "Live Server" works).

## Host it on GitHub Pages
1. Create a public GitHub repository and upload every file in this folder (keep the `css` and `js` folders).
2. Go to Settings → Pages → Source: "Deploy from a branch" → `main` / `root` → Save.
3. After about a minute the site is live at `https://<username>.github.io/<repo>/`.

## API key (optional)
The MBTA V3 API works without a key (20 requests per minute). To raise the limit to 1,000 per minute, register for a free key at https://api-v3.mbta.com and paste it into `js/config.js`:
`const MBTA_API_KEY = 'your-key';`
A key used in a browser-only app is always visible in the network requests. Fully hiding it would need a backend proxy, which is outside the scope of this course.

## Who did what
| Member | Files | Part |
|---|---|---|
| Artesa Qela | `js/journey.js`, `js/alerts.js`, page head, track and train, alerts section | SVG track, scroll-driven train, reduced motion, colour-coded service alerts |
| Orsiola Salihu | `js/config.js`, `js/routes.js`, navbar, footer | `fetch()` helper, error messages, route list, filters, search, route details |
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
