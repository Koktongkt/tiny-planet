# Railway alignment study · Phase 2

This development preview includes the bee farm from 707c74d. Run `npm run dev` and open
`/?enter&nosave&t=day&view=zone&railDraft&shot=forest`.
Replace `railDraft` with `railBefore` for the coastal route. The camera uses the same local offsets relative to the engine on either line.

| shot | Review |
| --- | --- |
| forest | Lower camphor grove, looking across the train |
| ride | Forward view from the observation car |
| meadow | Seaward side of the grass boundary |
| field | Train from the meadow slope |
| village | Outer edge of the square |
| lake | Southern lake bank |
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

The five pads are scenery. Leave timetable, boarding and saves unchanged. Review the village foundations and the steep bank east of the river before engineering the grade. A tunnel would need a separate terrain and sightline study. Do not merge the preview as a playable route.
