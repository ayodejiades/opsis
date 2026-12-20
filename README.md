# SafeStep Lagos

By **Team Discreet**: Demilade Ayeku (lead), Ayodeji Adesegun, Michael Omijie.

An accessible BRT trip guide for the Ikorodu Road corridor. WFEO Hackathon 2027, Challenge 1: Inclusive Mobility.

## What it does

- Published LAMATA fare for a trip, and its share of the minimum wage
- Distance from each station to the nearest mapped footbridge and crossing, so risky stops stand out
- Read aloud, larger text, high contrast, keyboard and screen reader support
- Works with no signal after the first visit
- Rider problem reports, kept on the phone until the rider sends them
- A preview of the same guide as a text message service

## Run it

```bash
npm install
npm test
npm run build
npm run preview
```

`npm run data` rebuilds `src/data/stations.json` from the OpenStreetMap snapshot in `data/raw`.

The concept drawings are in `docs/drawings/`: Maryland crossing plan (1:200) and cross section (1:50), each in SVG and PDF. Dimensions are assumed; a site survey and engineering design are still required.

## What the data can and cannot tell you

- Fares: LAMATA list effective 2 March 2026. Only listed station pairs show a fare.
- Distances: straight line, from OpenStreetMap on 13 December 2026. Not a site survey. A mapped bridge may not cross the road you need, and may have no ramp.
- Ojota has no mapped stop in the snapshot, so it shows no data.
- No SMS number or shared report server is live yet.

## Credits

Map data © OpenStreetMap contributors (ODbL). Fraunces and Hanken Grotesk (SIL OFL). Visual system adapted from our team's Abide project.

## 3D images

`public/scene-*.jpg` are rendered from `scene3d/`. Run `scene3d/fetch.sh` to get the models (Microsoft Rocketbox, MIT; Poly Haven wheelchair, CC0), then `npx vite scene3d --port 4180` and `node scene3d/shoot.mjs`.
