# Sheep shearing (v1.71)

The existing 13 sheep retain their original identity, size, head, limbs, paths and
sound. Only their torso fleece, wool lobes and short upper-leg coat volume change shape. Bone lengths and joints are unchanged. The fresh-shorn body
is 69% of its former width and 72% of its former coat height, with wool lobes
re-emerging progressively. No shader animation, per-frame texture processing,
countdown, injury, XP or new crafting interface.

The blacksmith at the original village and the existing Alpine smith sell the
same forged-iron spring shears. Shape references: [London Museum, late-medieval
iron shears](https://www.londonmuseum.org.uk/collections/v/object-36145/shears/)
and [Museum Wales, medieval/post-medieval looped iron shears](https://museum.wales/collections/online/object/6a8b828a-81c2-3ffe-be4f-3a5d4186e13e/Medieval--Post-Medieval-iron-shears/).
The model is a new low-poly representation of the bow and inward edges, not a
modern pivoted scissors. Both wool and shears icons are rendered from actual
item geometry by the existing portrait generator.

## Config
- Shears cost 8 gold; can be sold back for 4; each smith has 12.
- 2–3 separate wool items per sheep, grouped automatically in the ordinary bag.
- 10 seconds per shearing, 6-second expiry grace, 60 minutes for full regrowth.
- The private shear_rules function controls duration, regrowth, yield and optional bag
  capacity. The existing bag has no non-log capacity limit, so the default is
  unlimited. With a capacity configured, wool that does not fit is dropped
  as a stack beside the same sheep, on its existing clear path.
- Existing drop/pickup quantity controls transfer wool. It cannot be eaten;
  shears can be held, stowed, dropped, picked up and traded. No textile recipe
  or wool buyer has been added.

## Authority
The private sheep_fleece table stores one row per stable sheep id. Each row
has a deterministic route matching the client, a last-shorn timestamp and
a time-limited reservation with the holder, exact tool, start and frozen route
clock. Existing authenticated/guest RPC locks the player and sheep rows,
verifies range and held tool, rejects concurrent reservations/early or duplicate
completion and grants wool in the same transaction as the shorn timestamp.
Changing action, moving away or cancelling ends the reservation; losing a
connection releases it automatically at expiry. The animal eases back into its
shared route rather than becoming stuck. As in the rest of the game, local
movement is client-driven, while server checks the beginning, saved movement
and end; it is not a replacement for an authoritative physics simulator.

Existing read responses carry a small sparse fleece map; the usual changed
notification refreshes clients when a reservation or shorn state changes.
Regrowth and the recovery route calculate directly from timestamps without
periodic DB writes or extra subscriptions. The shears hand and crouch pose
use the same reservation clock in multiplayer.

## Tests
PGlite regression on the full migration chain, merchant and animal identities,
range/reach, competing reservations, early and duplicate completion, interruption,
expiry, full regrowth, ordinary quantity transfers, capacity fallback, state
privacy. NullEngine geometry verifies full, recently shorn and intermediate
volume plus fixed head/legs and grounded articulated shearing. Existing animal
and movement suites check preserved behavior. Phone-sized browser checks do not
measure actual iPhone temperature or FPS.
