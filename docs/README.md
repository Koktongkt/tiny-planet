# Tiny Planet shared frameworks

Start with the [project instructions](../AGENTS.md). Find the task below, then open the guide and its implementation together. These relative links work in a repository checkout and on GitHub. In a tool without automatic project context, open `AGENTS.md` and `docs/README.md` manually.

| Task | Guide | Implementation or evidence |
| --- | --- | --- |
| World collections and gathering | [Design and integration](world-collections.md) · [Generated audit](collection-audit.md) | [Catalogue](../src/collections/catalogue.js) · [Timing](../src/collections/contact.js) · [Grip](../src/collections/grip.js) · [Save import](../src/collections/save.js) · [Studio](../collectionstudio.html) · [Tests](../tests/unit/world-collections.test.mjs) |
| Add or change a menu (satchel, journal, workbench, settings, gifts, museum…) | [Menus, Cloud pocket](cloud-pocket.md) | [Shared look](../src/ui/pocket/pocket.css) · [Pages](../src/ui/pocket/Pocket.jsx) · [Small card](../src/ui/pocket/Card.jsx) · [Workbench frame](../src/making/Frame.jsx) · [Museum](../src/ui/museum/Exhibitions.jsx) · [Phone test](../tests/smoke/satchel.mobile.spec.js) · [Desktop test](../tests/smoke/journal.spec.js) |
| Manage memory on every target | [A–D memory checklist](memory-framework.md#memory-checklist) | [Manager](../src/memory/index.js) · [Scheduler](../src/memory/scheduler.js) · [Static geometry](../src/memory/paintedBatch.js) · [Residency](../src/memory/residency.js) |
| Check mobile memory and visual regressions | [Memory checks](memory-framework.md#regression-checks) · [CI](ci-architecture.md) | [Runner](../tests/perf/memory-check.mjs) · [Limits](../tests/perf/memory-budget.json) · [Startup](../tests/perf/mobile-memory.mjs) · [Journey](../tests/perf/memory-journey.mjs) · [Visual comparison](../tests/perf/memory-visual.mjs) · [Region visits](../tests/perf/region-memory.mjs) · [Repeated play](../tests/perf/memory-lifecycle.mjs) |
| Change loading or Start | [Title art and behaviour](../ART_DIRECTION.md#loading-screen) | [Boot](../src/title/boot.js) · [Garden](../src/title/animateTitle.js) · [Smoke test](../tests/smoke/loader.spec.js) |
| Build or revise a pet or wildlife | [Animal framework](animals.md) · [Directory](animal-directory.md) | [Profiles](../src/animals/profiles.js) · [Encounters](../src/animals/encounters.js) · [Ink](../src/animals/ink.js) · [Pet rig](../src/pets/Quadruped.jsx) · [Wildlife templates](../src/memory/wildlife.js) · [Checks](../tests/unit/animal-ink.test.mjs) |
| Build or revise a player or villager | [Character directory](characters/README.md) · [Six phases](characters/six-phase-guide.md) | [Shared rig](../src/GhibliPerson.jsx) · [Design decisions](characters/cozy-chibi-framework.md) |
| Share player and villager movement | [Shared human movement](characters/shared-motion.md) | [Controller](../src/animation/controller.js) · [Spring physics](../src/physics/springs.js) |
| Add or tune indoor furniture interactions | [Cottage furniture](home-furniture.md) | [Choices](../src/home/personal.js) · [Furniture menus](../src/home/CottagePanel.jsx) · [Household](../src/home/household.js) · [Pip visits](../src/pets/houseVisit.js) · [Pip indoors](../src/pets/HousePip.jsx) · [Hearth](../src/home/Hearth.jsx) · [Rain](../src/home/RainGlass.jsx) · [Quilt](../src/props/items/quilt.js) · [Mats](../src/props/items/softMats.js) · [Plants](../src/props/items/plants.js) · [Window views](../src/home/Outlook.jsx) · [Timing](../src/home/furniture.js) · [Activities](../src/home/Activities.jsx) · [Tests](../tests/unit/furniture.test.mjs) · [Detail tests](../tests/unit/cottage-details.test.mjs) |
| Animate characters, actions and walks | [Eight villager animation phases](characters/villager-animation.md) · [Character animation](characters/chibi-animation-guide.md) | [Motion](../src/characters/motion.js) · [Gaits](../src/animation/villagerWalk.js) · [Routines](../src/npc/routines.js) |
| Review villager movement, ground contact and work | [Travel study](characters/travel-study.md) | [Travel controller](../src/animation/travel.js) · [Idle gestures](../src/animation/idle.js) · [Support queries](../src/physics/support.js) · [Action previews](../src/animation/actions.js) · [Work timing](../src/animation/work.js) · [Handoffs](../src/animation/handoff.js) · [Farm contact](../src/animation/familyContact.js) · [Secondary motion](../src/animation/secondary.js) · [Review studio](../travelstudio.html) |
| Check outdoor physics, collision and path clearance | [Blocking framework](blocking-framework.md) | [Blockers](../src/world/blockers.js) · [Moving actors](../src/physics/actorSpace.js) · [Making way](../src/npc/makeWay.js) · [Actor tests](../tests/unit/actor-space.test.mjs) · [Routing](../src/npc/route.js) · [Footprint checks](../tests/smoke/footprints.spec.js) |
| Build and place scenery | [World assets](world-asset-framework.md) · [Asset policy](../ASSETS.md) | [World](../src/world/) · [Props](../src/props/) |
| Keep the follow camera clear of scenery | [The follow camera](world-asset-framework.md#the-follow-camera) | [Camera fade](../src/world/cameraFade.js) · [Camera rig](../src/App.jsx) · [Tests](../tests/unit/camera-fade.test.mjs) |
| Change the map or planet view | [Map and planet view](map-and-planet-view.md) | [Places](../src/minimap/places.js) · [Map](../src/minimap/Minimap.jsx) · [Planet detail](../src/world/orbitDetail.js) · [Tests](../tests/unit/minimap.test.mjs) |
| Work on the bee farm | [Bee farm](bee-farm.md) | [Layout](../src/beefarm/layout.js) · [Scene](../src/beefarm/BeeFarm.jsx) · [Tests](../tests/unit/bee-farm-layout.test.mjs) |
| Work on the camphor forest and its monkeys | [Forest guide](camphor-forest.md) | [Climbing trees](../src/world/climbTrees.js) · [Monkey rig](../src/world/monkeyRig.js) · [Moves](../src/world/monkeyMoves.js) · [Actions](../src/world/monkeyActs.js) · [Tree life](../src/world/monkeyCanopy.js) · [Tests](../tests/unit/monkey-mind.test.mjs) |
| Work on the birch grove, chopping and birch recipes | [Birch grove](birch-grove.md) | [Layout](../src/world/birchGrove.js) · [Scene](../src/world/BirchGrove.jsx) · [Chopping](../src/world/BirchChop.jsx) · [Tests](../tests/unit/birch-grove.test.mjs) |
| Work on the apple orchard, shaking its trees, the hay and apple recipes | [Apple orchard](orchard.md) | [Layout](../src/world/orchardLayout.js) · [Scene](../src/world/AppleOrchard.jsx) · [Activities](../src/world/OrchardPlay.jsx) · [Tests](../tests/unit/orchard.test.mjs) |
| Work on Windmill Meadow | [Meadow guide](meadow.md) | [Flock and wildlife](../src/meadow/) · [Grass](../src/world/MeadowField.jsx) · [Scene checks](../studios/checkWildlife.js) |
| Add wakes, splashes or water contact | [Water interactions](water-interactions.md) | [Trail history](../src/world/waterTrail.js) · [Regional batch](../src/world/WaterInteractions.jsx) · [Damp footprints](../src/world/Footprints.jsx) · [Checks](../tests/unit/water-trail.test.mjs) |
| Change fishing: casting, reeling, fish in the water, the fishing camera | [Fishing](fishing.md) | [Rules](../src/systems/handline.js) · [Controls](../src/ui/fish/Handline.jsx) · [Her pose](../src/art/chibi/fishing.js) · [Fish and water](../src/art/fish/waterView.js) · [Camera](../src/world/fishingCamera.js) · [Rule tests](../tests/unit/handline.test.mjs) · [Cast tests](../tests/unit/angling.test.mjs) |
| Work on the harbour | [Harbour and lighthouse](harbour.md) | [Layout](../src/world/harbourPlan.js) · [Scene](../src/world/HarbourScene.jsx) |
| Match colours, outlines, sky and shadows | [Art direction](../ART_DIRECTION.md) · [Outdoor lighting](outdoor-lighting.md) | [Materials](../src/props/kit.js) · [Sky](../src/world/sky.jsx) |
| Check a change or prepare a release | [CI and verification](ci-architecture.md) | [Workflow](../.github/workflows/ci.yml) · [Performance limits](../tests/perf/budget.json) |

## Changes that cross systems

For a new walking style, start with the animation guide. If the change also moves the character through the world, check collision and routing. For a new bench, review world assets, approach clearance and seated poses. The blocking guide covers outdoor movement and solids. A general physics framework has yet to be defined.

## Registering a shared framework

Use this checklist when adding a system or sharing one across features. An existing guide can be the entry point.

- [ ] Give the guide a stable path and a task-oriented entry in the table above. Link related guides in both directions where useful.
- [ ] Document scope, shared code, extension points and one working example. Specify units, coordinate spaces, timing and which system owns state where relevant.
- [ ] Include a reproducible preview or test, success criteria, known limits and the location of approved decisions.
- [ ] When replacing guidance, update incoming links and label historical decisions. Keep platform pointers unchanged unless the entry point moves.
- [ ] Run `node --test tests/unit/agent-docs.test.mjs` from the repository root to check discovery links.

For example, a future physics guide could specify simulation time steps, collision ownership and a slope test. It would link to the existing blocking guide for outdoor solids. A shared animation guide spanning villagers, pets and props could link back to the character-specific gait and pose rules.
