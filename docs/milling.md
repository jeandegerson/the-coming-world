# Functional watermill (1.75)

The existing river mill is now a two-storey working building. The ground floor houses the wheel axle, pit gear, wallower, clutch lever, chute and flour sack; the loft contains the stationary bedstone, driven runner, hopper and grain storage. The exterior wheel turns independently of the clutch. A guarded timber stair connects the floors. The existing miller (Marcel) visits both levels and demonstrates the lever only when the mill is free.

Players harvest ripe wheat from the existing fields, load wheat upstairs using the quantity selector, engage/stop the lever downstairs, and retrieve flour downstairs. A batch is reserved to its depositor; wheat can also be recovered upstairs. Milling is calculated from elapsed server time, including while disconnected, rather than client timers. Stopping preserves the fractional processing time. Unclaimed batches release after a five-minute abandonment interval, with remaining wheat and flour held for the owner's next authenticated world request. An idle NPC mill consumes actual vendor wheat to replenish flour stock without touching player batches.

## Initial tuning

- Hopper: 20 wheat. Two wheat produce one flour every ten seconds.
- 48 ripe wheat nodes in existing fields, regenerated with an average five-minute depleted-cell event.
- Miller sells wheat at 2 gold, buys at 1; sells flour at 5, buys at 2. Baker buys flour at 3 and sells at 6.
- Bakery oven: 1 flour -> 2 bread after 15 seconds; delivered to owner's inventory on next state read.
- NPC stock conversion: 90-second interval while mill is free, flour stock capped at 16.
- Server constants live in db/milling.sql; visual layout and site positions in mill.js.

## Persistence and safeguards

Additive private, RLS-enabled tables store the batch, owner returns and bakery jobs. Existing `land_action` RPC retains its signature and serialises batch changes. Inventory changes, output claims and wheat harvest are transactional. Spatial and floor checks protect interactions. No player save or existing world object reset is required. Existing state refresh and broadcast transport are reused. All clients derive continuous wheel/stone animation from shared timestamps.

## Validation

Economy tests execute the migration chain in PostgreSQL-compatible PGlite, including ownership contention, race-safe harvest and loading, conversion, partial pause/resume, collection, return escrow, trade and baking. Geometry tests exercise door, both floors, staircase, interaction targets and miller route. Browser tests exercise the real contextual controls, quantity selection and floor saves at phone viewport size. Physical iPhone/iPad thermal and frame-rate measurements remain to be done. Existing sound clips are reused spatially; no newly recorded machinery sound was available.


## Workshop refinement (1.78)

The ground floor now has a continuous hub and axle passing through an actual stone aperture, a 24-tooth pit wheel on the axle and a 12-stave lantern wallower. Matching tooth pitch and a 2:1 rate make the waterwheel, gear and running stone mechanically coherent. A sliding clutch collar and linked lever ease into their positions. The stone floor has small working windows; a low, dim work lamp provides warm local light. Oak framing supports the loft and gears, with an open guard rail; the chute feeds a sack with a fixed mouth and changing belly and fill. The hopper is tapered and remains targetable on all sides. The mill uses the ordinary player-controlled camera without a shortened indoor orbit. Assembled wall and staircase surfaces use the same finite-sightline transparency as other buildings; only actual foreground pieces obscuring the character are revealed.

Existing cue material is now positioned at the wheel, wood gears and millstones, with separate cadence, stereo position, and reduced loudness across walls/floors. No new synthesis profile or network writes are required. Player batch rules and geometry coordinates are unchanged.


## Floor-aware indoor transparency (1.81)

The walking camera is unchanged in all buildings. An occupied building now uses an architectural cutaway: remove its camera-facing outer shell and near stair rails, roof/ceiling and, on a lower level, the complete storey above. Back walls, current-floor furniture and neighboring buildings stay solid. Upstairs, the loft floor and the objects on it are restored. An upper-storey view filter also masks objects and inhabitants above the occupied lower floor, except the local character crossing a staircase. Outside, the existing finite player-silhouette majority test remains unchanged. This is rendering only; collisions, NPC schedules and the multiplayer world are untouched.
