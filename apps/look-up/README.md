# Look Up

Point at the sky and see real satellites passing above you — labelled, moving live, with a countdown to the next visible ISS pass. Orbit data is a daily CelesTrak GP snapshot baked at build time (no live third-party calls in the browser).

Hosted at [https://akshaychdr.github.io/tech-demos/look-up/](https://akshaychdr.github.io/tech-demos/look-up/).

## Run locally

```bash
cd apps/look-up
bun install
bun run fetch-catalog   # optional first run; prebuild also fetches
bun run dev
```

Open `http://localhost:5188/tech-demos/look-up/`.

### Simulation mode (no sensors / fake camera)

Add `?sim=1` to emulate San Francisco location, sweeping compass, and a gradient “night sky” instead of the rear camera — useful for desktop recordings:

```
http://localhost:5188/tech-demos/look-up/?sim=1
```

For Chromium with a fake webcam:

```bash
chromium --use-fake-device-for-media-stream 'http://localhost:5188/tech-demos/look-up/?sim=1'
```

## Tests

```bash
bun test
```

The ISS look-angle test checks az/el against a fixed reference instant within 1°.

## Build

```bash
bun run build
```

`prebuild` fetches and gzips the CelesTrak catalog into `public/data/`. GitHub Pages rebuilds daily via workflow cron so the snapshot stays fresh.