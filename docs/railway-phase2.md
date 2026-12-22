# Railway alignment study · Phase 2

This development preview starts from 4ff4255. Run `npm run dev` and open
`/?enter&nosave&t=day&view=zone&railDraft&shot=forest`.
Replace `railDraft` with `railBefore` for the coastal route. The camera uses the same local offsets relative to the engine on either line.

| shot | Review |
| --- | --- |
| forest | Lower camphor grove, looking across the train |
| ride | Forward view from the observation car |
| meadow | Wildflower verge at the rural stop |
| field | Train from the meadow slope |
| village | Outer edge of the square |
| lake | Southern lake bank |
| bridge | River outlet trestle |
| coast | Return to open water between woodland and meadow |

For a custom frame, set `window.railSurvey = [2.87,1.34,-.098,.456,-.9,0,.265,61]` in the preview. Values give the engine longitude, camera distance behind, left offset, height above track, target distance behind, target left offset, target height and field of view. Negative distances are ahead. Reload to reset.

## What changed

Phase 1 measured the original ring at 56.5 world units. Options A (57.4, coastal), B (62.1, countryside) and C (69.0, explorer) informed a 63.9-unit hybrid. It reaches latitude −0.139 in the lower camphor grove and −0.233 in the meadow. Both inland arcs return to the original route. The village, river and harbour alignment stays intact. The preview omits trees within a 0.46-unit strip on either side and trims meadow grass. Review tree relocation before adopting any of this in play.

## Temporary boarding pads

| Site | Longitude in radians | Side looking forward | Sampled ground variation in world units |
| --- | ---: | --- | ---: |
| Village Square | 5.86 | Left | 0.113 |
| Lakeside | 0.61 | Left | 0.052 |
| Harbour | 1.95 | Left | 0.013 |
| Camphor Forest | 2.70 | Right | 0.023 |
| Windmill Meadow | 4.51 | Left | 0.039 |

The original left-side woodland pad met a camphor and a Keeper column. The opposite side cleared both. Screened the 1.3 × 0.35 footprints at 0.05-unit intervals and checked 4,800 segments with a 0.18-unit half-width against registered static blockers. The river uses the existing bridge deck. These checks exclude moving actors, canopy overhang, boarding clearance and walking access.

The five pads are scenery. Leave timetable, boarding and saves unchanged. Review the village foundations and the steep bank east of the river before engineering the grade. A tunnel would need a separate terrain and sightline study. Do not merge the preview as a playable route.
