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

## Milestone C · Terrain integration review

Open `/?enter&nosave&t=day&view=zone&railDraft&engineering&terrain&shot=loop`.
Omit `terrain` for the approved Milestone B comparison. Both use the same
gauge and alignment. This is a development preview only.

- **7 · Shaping.** Blend the top of the embankment back to natural ground
  over 0.39 units from the centreline. Cut into the forest ridge between
  2.92 and 3.42 radians. The deck and bridge span are excluded from grading.
  Sample the same profile for surface vertices, gravel and ground cover.
- **8 · Structures.** Trestle stringers, intermediate guard rails, caps,
  fittings and bank stones follow the timber bents. The high approach at
  5.56 radians has paired masonry culvert mouths. These are visual recesses
  and do not carry water in the simulation.
- **9 · Landscape and access.** Ferns and shrubs line the grove, flowering bushes
  border the meadow, and shorter plants leave the lake and harbour views
  open. Reposition conflicting camphors where a free planting site exists,
  omit unresolved trees in the preview, and keep the four crossing approaches
  and five boarding areas free of the new planting. Connect the crossing
  decks to walking height with stepped timber approaches.

The revised terrain preview scales body width by 1.20 and height by 1.32 above the running
gear. The 0.14 gauge, wheel positions, body length and 0.44 spacing stay
fixed. Pads move 0.048 farther out relative to Milestone B. Run
`node --test tests/unit/rail-terrain.test.mjs` for the 12,000-sample clearance
sweep, grading and both carriage detail levels. The sweep checks a rigid
coach footprint against the pad edges, bridge railings and crossbucks.
Recheck sway, boarding, collisions and moving pedestrians in the gameplay pass.

### Open station design review

- The five partial shelters share one kit without station labels. A rear pair of
  braced posts leaves the front open. The roof, fixed display clock, lantern,
  timetable and slatted seat are scenery for review.
  Station trim follows the local tangent of each board. A single tangent for
  the whole platform can cut across the clearance envelope on bends.
- The river trestle uses the village bridge palette, beam courses, capped
  posts and staggered stonework. Keep the braced substructure and rail gauge.
- Seed the rail verge independently. Append the established grass, tall grass,
  fern, bush and flowering bush recipes to the existing vegetation batches.
  In [railVerge.js](../src/world/railVerge.js) use the actual grade and
  distance along the line. The lake carries taller grass, the harbour only
  short tufts, the shaded bends ferns and the meadow flowering shrubs.
  Leave gaps between groups and keep the trestle, platform approaches,
  crossings and fishing net clear. Check the live five-stop alignment.
- Clearance checks include the canopy footprint, hanging fixtures, platform
  trim and individual post caps. These are static checks for the review train.
  This option does not provide interactive boarding or live station schedules.


### Station access

Each stop has two end staircases and a rear approach. The visible steps
and walking surfaces use the same layout in `src/world/stationFloor.js`.
At each tread the walking height comes from intersecting the radial up
direction with the flat top. A narrow seam allowance keeps walkers on the
higher board across joints. Outside the station the usual ground rules apply.

The player, outdoor villagers, Pip and the market calico sample these surfaces.
The player follows descending treads when grounded and retains jump velocity.
The terrain test samples three lanes of all 15 runs, checks the pet ground pose
and includes the stairs in the train clearance sweep. The check covers root
placement. Individual animated feet and paws do not have independent stair IK.

### Design A · Enclosed heritage train

The terrain preview dresses all four train groups with the forest-green steam
engine and three cream and burgundy coaches. The first coach has three standard
windows, the second has two picture windows, and the third has a round side
light, a rear door position and two red marker lenses. The windows are opaque
painted inserts. No passenger figures, driver or seating poses are needed for
this visual study. The permanent live ride and its open coach remain unchanged.
The drive rods are static pending the motion pass.

Use the terrain review URL above and set
`window.railSurvey = [4.33,-.11,1.56,.71,.64,0,.17,39]` to see the full train.
Run `node --test tests/unit/heritage.test.mjs` for the desktop and touch
mesh budgets, clearance limits and teardown.

### Heritage A proportion review

Relative to the first 1.08 draft the engine is about 17% taller from railhead
to stack and its body is 11% wider. Fixed axle spacing, gauge and car length
preserve curve tracking. The review bridge guards move outward .012 per side.
The locomotive has a layered lens, rounded tank, brass trim and opaque glazing
with painted reflections. The shared drawbar and wheels stay at original scale.

The previous flat-roof draft lowered platform height above track datum from .095 to .062. A shallow roof
brings the ridge down from .7565 to .7205 above the boards. Together these
lower the station silhouette about 8%. The clock and lantern move to the rear
posts. In the standing strip check the actual mesh using upward rays against
the tallest roster height (.658 for Tetsuo) with .01 additional clearance.
This checks standing height and does not simulate a jump or raised tools.

### Pitched shelter and train size review

Return to the prior tiled pitch, ridge and timber framing. Keep the lowered
platform and rear-mounted fixtures. The pitched assembly is set .105 higher
than the original low eaves to keep Tetsuo's path clear. Bench slats remain.

Append `&sizeStep=0` through `&sizeStep=3` to the terrain review URL.
A is the current refined train. B, C and D increase rail-to-stack height,
length and spacing by 20%, 40% and 60% respectively. Width increases by
4%, 8% and 12% to retain tread contact on the same gauge. The nominal
wheel centre shifts laterally by at most .00852 against a .011 half tread.

With no sizeStep, the terrain preview uses the revised D. Keep vertical
scale 1.60, length and spacing 1.92 and width 1.30. Compensate wheels
locally to keep circular treads and set rail centres to ±.0923. Move the
platform centres to ±.408, bridge guards to ±.352 and crossing signs to
±.39. The terrain grading follows the eased alignment. Vehicle pitch and
heading follow the outer axle contacts. The locomotive splits lateral
curve error between its outer and centre wheels.

The 12,000-position test covers the revised D only. It checks the vehicle
envelope against station and bridge fittings, adjacent coach roof boxes,
chassis clearance over the graded ground and lateral wheel alignment.
It does not simulate boarding, crowds or every decorative mesh.

### Four-coach heritage preview

The terrain study now runs a locomotive, a red divided-window saloon,
an amber panoramic lounge with a raised clerestory, a green parcels van
with sliding doors and a burgundy observation coach with rear markers.
All cabins are enclosed with no occupants. Preserve the revised D gauge,
wheelbase, roof clearance, car spacing and pitched shelter.

For the loop review, centre the front door of coach 2 (the amber panoramic
lounge) on each short platform. Count from the engine, excluding the
locomotive. The engine leads this point by (2 × .44 − .137) × length.
Only this door is the stop reference. No boarding logic is enabled.
The whole skin uses six meshes including the headlamp. Mobile uses
flat wheel inserts and flush trim to stay under 9,000 triangles.

## Milestone E · Mechanical realism (phases 13–15)

Use the development URL
`/?enter&nosave&t=day&view=zone&z=forest-giant&railDraft&engineering&terrain&shot=loop`.
Omit sizeStep to use the approved four-coach D. The study is isolated from
ordinary saves and the live travel system. The review video uses fixed
trackside camera cuts. The live loop camera follows the engine.

- **13 · Running gear.** Wheel and pin angles use continuous route distance
  divided by the scaled rolling radius. The two sides are quartered. Rods
  follow the crank pins, and each pair of drawbars shares a midpoint
  between the two chassis pivots. Reuse the merged meshes and upload
  the moving tail of each vertex buffer. Body pitch and heave vary with
  acceleration and sleeper travel while wheels stay on their axle poses.
- **14 · Service.** Build a travel-time table for each leg once. Sample
  grade and tangent change, slow across the trestle until the rear coach
  has crossed, and ease into and out of a 2.45-second hold at each stop.
  Keep travelled distance unwrapped for wheel phase across longitude zero
  and across the start of the next lap.
- **15 · Steam and light.** Use one depth-tested transparent batch for
  up to 32 stack wisps, 12 cylinder jets and 40 window halos. Cache
  each emission at its historical chimney or cylinder pose. The soft
  noise mask expands as the vapour rises, drifts and fades. Sample engine
  effort at emission time so braking cannot pull older steam backwards.
  In daylight widen stack wisps by 38% and increase opacity as the plume
  expands. Cool shading on the lower edges keeps the core visible against
  bright sky. Fade these adjustments out before nightfall.
  Dim the amber glass and add a small soft falloff at each main pane
  at dusk and night. No additional light sources or bloom pass.

Run `node --test tests/unit/rail*.test.mjs tests/unit/heritage.test.mjs`.
The couplers and suspension are visual approximations.

## Milestone F — passenger review (phases 16–18)

Open the development server at
`/?enter&nosave&t=day&view=zone&z=forest-giant&railDraft&engineering&terrain&shot=travel`.
The default trip starts at Lakeside. Use `&station=0` through `&station=4`
to start at Village Square, Lakeside, Harbour, Camphor Forest or Windmill
Meadow respectively. The live game and the existing loop shot keep their own
timetables. No save migration is needed.

16. Pick a destination near the coach 2 door. The preview holds each stop
    for eight seconds. The door slides open only on the platform side.
    Boarding checks the fare and the remaining door time before charging.
    The first ride is free and later rides cost one coin.
17. The player fades out in place over 0.22 seconds and stays hidden on board.
    The train, doors and journey share a single clock. The progress bar
    covers the current leg. Lakeside to Harbour includes bridge cameras.
18. Use Alight here at a stop to leave early. At the selected stop the
    player fades in automatically if no choice is made. Control
    resumes at the waiting point. Boarding stays locked until departure.

Run `node --test tests/unit/passenger.test.mjs tests/unit/heritage.test.mjs`
for journey, fare, door and model checks.

## Milestone G — living railway review (19–21)

Use the Milestone F URL with `&station=2` for Harbour. Replace `t=day` with
`t=night` and use `&station=1` for Lakeside. Tap once to start the audio.
All five stops hold for eight seconds in this preview. The doors take 0.52 s
each way. The last boarding needs 0.22 s of clear time. This leaves just
over 6.7 s to board. The departure whistle starts 1.45 s before motion.

19. The ambient bus samples the train's actual wheel clock and listener
    distance. Wheel clacks, steam beats and braking follow speed. A two-note
    chime marks arrival. A latch sounds as coach 2 opens and closes.
    The softer night whistle has one call.
20. Oharu at Harbour and Hoshino at Lakeside are staged visitors using their
    existing rigs. The first pass demonstrates the reactions. Later greetings
    run once in three laps, independently of the gull's five-lap cycle.
    The gull takes flight by day and briefly wakes at night. Pip uses his
    existing travel state and rejoins beside the player on the platform.
21. Station lamp halos scale at dusk, coach lights retain their approved
    falloff, and rain widens the steam plume and reduces its rise without
    adding particles. The lantern glow is excluded from clearance rays.

The staging is for the no-save review only. Replace the two preview visitors
with scheduled visits from the live cast during integration. Keep the actor
footprints and platform waiting points clear and avoid spawning duplicates.
Test with `node --test tests/unit/rail*.test.mjs tests/unit/passenger.test.mjs`.

## Milestone H — live service (22–24)

22. The standard world uses the five-stop schedule. The station action opens
    the timetable, even before the train arrives. Choose any other stop.
    Coach two handles the first free ride and later one-coin fares. Each stop
    lasts eight seconds, including door movement. Alight at an intermediate
    stop or wait for automatic arrival. The companion uses the opposite end
    of the platform from the scheduled visitor.
23. Keep one clock for wheels, sound, doors, boarding and animal reactions.
    Only the explicit art review mounts stand-in people. Live visits are
    optional solo activities, with Oharu leaving net work for Harbour every
    third morning and Hoshino visiting Lakeside on odd nights during study.
    Wet weather, shared jobs and social actions take precedence. Route both
    ways through the side stairs and retain the normal navigation checks.
24. Run the unit suite, including all 20 station pairs, the 12-day schedule,
    stair contacts, coach clearance and the seam. The desktop smoke test
    uses the station prompt, selects Camphor Forest and checks the fare after
    two intermediate stops. Check mobile startup memory and critical views
    against the existing budgets before merging.
