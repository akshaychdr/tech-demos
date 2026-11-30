# Look Up — plan

## Goal

Point your phone at the sky and see real satellites passing above you right now, labelled and moving live, with a countdown to the next visible ISS pass.

## MVP (in)

- Daily CelesTrak GP snapshot (active + stations + visual), fetched at build and via Pages cron; static gzip on Pages.
- SGP4 propagation in a Web Worker (~2 Hz), interpolated at 60 fps in the main thread.
- AR: rear camera + orientation + geolocation, Three.js HUD overlay, compass, horizon, ISS arrow, calibration.
- Next 5 passes + live countdown for ISS and bright objects.
- Desktop: draggable sky dome + 3D globe toggle.
- Satellite detail card on tap.
- `?sim=1` dev simulation for CI recordings.
- Unit test: az/el within 1° of a reference ISS sample.

## Out of scope

Accounts, server, push notifications, paid APIs.

## Stack

| Piece | Choice | Why |
|-------|--------|-----|
| Runtime | Bun | Monorepo convention |
| UI | Vite + React 19 + TS | Matches sibling demos |
| Style | Tailwind 4 + shadcn/Radix + Lucide | Consistent HUD chrome |
| Orbits | satellite.js | SGP4 in browser/worker |
| Graphics | three.js | AR overlay, dome, globe |
| Data | CelesTrak GP JSON → slim TLE gzip | No client CelesTrak calls |

## Tasks (vertical slices)

1. Scaffold + catalog fetch script + sample data for dev.
2. Orbit domain (az/el, passes, sunlit) + worker + tests.
3. Sensors (real + sim) + calibration state.
4. AR view + HUD.
5. Desktop sky/globe + pass list + satellite card.
6. Pages workflow cron + README + validation artifacts.

## Deferred

Push notifications, user accounts, full Starlink shell rendering, offline SW cache beyond static assets.