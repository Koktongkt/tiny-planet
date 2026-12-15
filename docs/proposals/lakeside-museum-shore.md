# Lakeside and Hoshino’s museum shore

Draft for review. No visual choices or gameplay changes have been approved.

## A walk from the falls to the museum

Let the player hear the falls behind them and see the rowboat first. Keep the water open beyond the boat. From the dock, frame the broken arch in the lake. At the museum entrance, repeat one carving from that arch so the player can make the connection without a quest prompt.

## First review

Capture the current approach, dock at player height and view back from the museum. Compare each with the same camera and daylight on desktop and phone.

- A keeps the existing shoreline and adds a mooring rope and two worn timber posts beside the boat.
- B adds two low pockets of reeds and rounded stones to A, leaving the landing and angler clear.
- C adds one half-buried carved stone to B, aligned with the drowned arch.

Start with B for a readable landing. Check whether C improves the view or gives away the discovery too early. Keep the existing lily pads visible. Review before committing visuals.

## Later interactions to explore

Test a seat on the free side of the dock facing the ruins, with a dry exit and room for the angler. After rain, try a brief ripple around a submerged column. If the player visits the museum afterwards, Hoshino could point out the matching carving. Keep the moment optional.

## Working alongside other branches

Keep initial experiments in lake-specific components. The Dock component in src/zones.jsx also serves the harbour. Leave its defaults, the shared water, terrain, character controllers, home and museum interior unchanged. Use the existing lake-waterfall and lake-museum views for regression comparisons.

Before integration, fetch current main and review overlapping edits. Preserve both sets of changes, especially in shared scene files. Check path access, water boundaries, angler clearance, phone taps and render budgets. Follow AGENTS.md for visual review, blockers, footprint audit and project checks.
