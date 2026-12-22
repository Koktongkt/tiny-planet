# Railway route review · Phase 3

This development preview includes the bee farm from 707c74d. Run `npm run dev` and open
`/?enter&nosave&t=day&view=zone&railDraft&shot=loop`.
Replace `railDraft` with `railBefore` for the coastal route. The camera uses the same local offsets relative to the engine on either line.

| shot | Review |
| --- | --- |
| loop | Automatic circuit with five preview stops |
| forest | Lower camphor grove, looking across the train |
| ride | Forward view from the observation car |
| meadow | Seaward side of the grass boundary |
| field | Train from the meadow slope |
| village | Outer edge of the square |
| lake | Southern lake bank |
| netYard | West drying rack and the curve out of Lakeside |
| bridge | River outlet trestle |
| coast | Return to open water between woodland and meadow |

For a custom frame, set `window.railSurvey = [2.87,1.34,.106,.465,-.9,.86,.26,64]` in the preview. Values give the engine longitude, camera distance behind, left offset, height above track, target distance behind, target left offset, target height and field of view. Negative distances are ahead. Reload to reset.

## What changed

The 63.9-unit hybrid at eeacdc4 crossed the flower field. The revised 60.6-unit loop leaves the village and river trestle in place. Keep these constraints when developing the route further.

- Windmill Meadow has a southern grass limit at latitude −0.487. The track peaks at −0.515 along that perimeter. The 0.29-unit gap from the centreline leaves about 0.18 beyond the ends of the sleepers. The temporary pad faces the sea. Meadow grass uses the original field generator with no railway cut.
- Lakeside has a straight platform section at latitude −0.652. The shortest sampled distance from the track centre to the southern waterline increases from 0.87 to 1.19 world units. The platform footprint clears the water by approximately 1.16 units, previously 0.38. Compare 4,800 track samples with 1,200 radial shoreline samples at lake water level. The closest point is on the curve back toward the harbour.
- The forest approach runs at −0.179 through the halt, 0.42 units farther from the interior. The observation camera looks past the side of the coach ahead. The study still omits nearby trees within 0.46 units of the track. Plan their relocation before introducing the route in play.

## Temporary boarding pads

| Site | Longitude in radians | Side looking forward | Sampled ground variation in world units |
| --- | ---: | --- | ---: |
| Village Square | 5.86 | Left | 0.113 |
| Lakeside | 0.61 | Left | 0.062 |
| Harbour | 1.95 | Left | 0.013 |
| Camphor Forest | 2.70 | Right | 0.023 |
| Windmill Meadow | 4.51 | Right | 0.027 |

The original left-side woodland pad met a camphor and a Keeper column. The opposite side cleared both. Screened the 1.3 × 0.35 footprints at 0.05-unit intervals and checked 4,800 segments with a 0.18-unit half-width against registered static blockers. The river uses the existing bridge deck. These checks exclude moving actors, canopy overhang, boarding clearance and walking access.

The five pads are scenery. Keep the review isolated from the saved game.

## Phase 3 route review

Open the development link above to follow the train. Use a fixed shot for close inspection. The moving review is restricted to the draft and runs on the scene clock. It takes 83.16 seconds for one lap of 60.64 world units with 1.3 seconds at each stop. Speed and dwell are compressed for review. The locomotive travels 1.32 units beyond the pad centre so the last car stops beside it.

The terrain sampler takes the higher ground under both shoulders, holds the station sites level and bounds the gradient around the entire loop including its seam. The bridge uses this same elevation. A 0.26-unit smoothing radius softens vertical transitions. Check the grade on the east bank with the bridge camera. Across 18,000 intervals the steepest sampled slope was 6.5% with about 0.13 units of maximum fill over ground outside the bridge. No natural rock cover remains above rail height on the woodland arc. Keep the canopy open below the trees instead of building an artificial mound over the Keeper site.

Two timber crossings mark intersections with the walking route near the harbour, at longitudes 1.35558 and 1.83759. Two more connect across the rails at the forest and meadow pads. Each pad has a short timber approach to the ground. These are draft locations. Pedestrian routing, full trails, moving gates, train collision handling, fares and passenger boarding still need gameplay integration. Normal play retains its original timetable. The grade and circuit checks are in tests/unit/rail-review.test.mjs.

### West net yard

The full-size rack on the lake side now faces the open strip along the bend. Sampling its footprint at 0.01-unit intervals gives approximately 0.64 units from the closest corner to the draft track centre, up from 0.29. A line 0.44 units in front of the rack leaves 0.22 units between the walker centre and the rack edge. The market-side net remains at its existing location for the mending routines.

## Railway roadmap

| Milestone | Phases | Scope |
| --- | --- | --- |
| A | 1–3 | Railway planning and route review |
| B | 4–6 | Track engineering |
| C | 7–9 | Terrain integration |
| D | 10–12 | Rolling stock |
| E | 13–15 | Mechanical realism |
| F | 16–18 | Stations and travel |
| G | 19–21 | Living railway |
| H | 22–24 | Integration |

### Milestone B visual draft

Use `/?enter&nosave&t=day&view=zone&railDraft&engineering&shot=loop`.
Remove `&engineering` to compare with Phase 3. The regular game and the
existing five review pads are unchanged.

- **4 · Curves and gradients.** Blend seven neighbouring alignment samples
  and their derivatives with matching weights. Lower the maximum grade from
  6.5% to 5.5%. Across 18,000 intervals the circuit measures 60.63 units,
  with the pad latitudes still −0.515 at Windmill Meadow and −0.652 at Lakeside.
- **5 · Track and foundations.** Add rail sections, chairs and fasteners on
  the sleeper spacing, faceted ballast, masonry on high fill and stepped
  wing walls at the two ends of the trestle. Keep gravel off the bridge.
- **6 · Crossings.** Test timber infill with wheel clearance, metal pins and
  cream and red crossbucks at the existing four pedestrian links.

This visual draft has no new gameplay colliders, working gates or signalling.
Check approach clearances, foundation contact, drainage and pedestrian routing
before integrating with normal play. Retain the west net yard setback.

### Material and size review

The revised engineering preview uses low, smooth gravel and rounded granite
blocks in the harbour palette. The stonework has alternating half joints,
a lighter cap and darker lower courses. The track gauge remains 0.14 units.

A separate capture tested roughly 8% wider and taller upper bodies without
moving the wheelsets or changing the car lengths. Keep the train in the draft
at its current size pending review. A 12,000-position horizontal sweep using
a 0.224 × 0.402 coach envelope including the ink outline found the tightest pad at Lakeside, with about
0.030 units of clearance at current width and 0.021 at the trial width.
This checks the five pad edges, bridge rails and crossing sign locations only.
Repeat the check with final rolling stock, loading, sway and boarding geometry.
