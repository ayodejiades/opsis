# Technical design

## The problem we chose
On the Ikorodu Road BRT corridor a rider needs three answers before leaving home: what will it cost, can I cross safely at both ends, and can I get that information if I cannot see well or have no data. Our design has two parts that feed each other: a trip guide, and a station crossing redesign aimed where the data says to look first.

## Part 1: the guide (built)

```
OpenStreetMap snapshot ──► scripts/build-data.mjs ──► stations.json ─┐
LAMATA published fares ─────────────────────────────► fare table ────┼─► guide() ──► screen
Rider reports (kept on the phone) ──────────────────────────────────┘          ├─► voice
                                                                               └─► text message (preview)
```

| Component | Choice | Why |
|---|---|---|
| App | React, TypeScript, Vite, Tailwind | Small static build, about 73 KB of script compressed, no server to run |
| Offline | Service worker precaches the build | Opens with no signal after the first visit |
| Voice | Browser speech synthesis | No audio files, no cost per trip |
| Data | Built at release from a dated snapshot | Works offline, every number can be traced |
| Reports | Stored on the phone, sent by the rider | No account and no personal data collected |

One `guide()` function produces the text for screen, voice and text message, so the three cannot drift apart. It shows a fare only where LAMATA lists one. It says "no data" where the map has none.

## Part 2: crossing redesign (concept)

Screening rule: a station is marked "Check first" when the nearest mapped footbridge is more than 300 m away in a straight line. In the 13 December 2026 snapshot that is Maryland (878 m), Ikorodu (811 m), Mile 12 (666 m), TBS (659 m) and Fadeyi (311 m). Maryland ranks first, so it is the candidate site. The map may be incomplete, so a site visit comes before any design is fixed.

![Concept plan](redesign-crossing.svg)

Safe System logic: on a wide, fast road, paint and signs do not protect a person who makes a mistake, so people and vehicles are separated.

- Footbridge with stairs and ramps. Ramp slope 1:12. For about 5.5 m clearance over the road that is about 66 m of sloping run, plus a rest landing every 9 m. Where land does not allow this, a lift with backup power.
- Median fence, so the bridge is the shortest legal way across.
- Tactile path from the stop to the ramp, handrails at two heights, non-slip surface, solar lighting, covered drains.
- Space for vendors and keke pick-up away from ramp mouths, so the access stays clear.

Published reporting shows why design matters: many Lagos footbridges go unused or are blocked, and wheelchair users report ramps they cannot use ([FIJ](https://fij.ng/article/freedom-on-wheels-how-lagos-stands-between-wheelchair-users-and-accessibility), [Punch](https://punchng.com/deadly-crossings-how-declining-footbridge-use-turns-highways-into-killing-fields)). Ramps should be tested with disabled users before handover.

## Limits
- Distances are straight line, not walking routes, and are not a survey.
- Step-free access at stations is not mapped, so the app does not claim it.
- We have not yet tested with riders. That is the first step of the pilot.
- Voice quality and language depend on the phone. English only for now.

## A lower cost option to test against the footbridge
Where a site survey shows that traffic can be calmed and stopped safely, a signalised crossing with an audible and tactile signal, a refuge at least 2 m wide, flush kerb ramps and median fencing may protect riders sooner and for much less. We prefer separation on the fast main carriageway and would use raised table crossings on service roads. The survey below decides.

## Proving it works
- Before building: video the site for the morning and evening peaks and count serious conflicts (less than 1.5 seconds to collision) between people and vehicles.
- Count who crosses at road level and who uses a bridge, including wheelchair users, older people and people carrying loads. Record vehicle speeds, kerb heights and night lighting.
- Three months after building, count again. Targets: at least half as many serious conflicts, at least 80 percent of crossings made at the safe point, and no access that depends on steps.

## Data protection
The app asks for no name or phone number. Reports stay on the phone until the rider sends one. A shared report list must follow the Nigeria Data Protection Act 2023.
