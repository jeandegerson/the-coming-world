# Private kitchen gardens (v1.101)

Only two dwellings have enough undisturbed land for an attached enclosure:
Eastwood Cottage (300 gold) and South Field Farmhouse (1,200 gold). The latter
replaces its ornamental beds and low wall. The cottage's existing tree remains.
The other five houses remain unchanged; expanding those plots would interrupt
resident routes or nearby structures. Both gardens have a real east-side door
and a 1.72 m wooden enclosure, with no exterior gate. Each has two turnip, two
cabbage and two leek positions, initially empty, using the existing sow,
growth, harvest, animation, highlight, and seed/inventory systems.

The rear entrance begins closed and unlocked, and its latch is independent of
the front door. The house key (including a ring-carried copy) operates both.
Replacing the house lock invalidates old keys for both. A visitor who can enter
an unlocked garden can harvest; ownership alone is not an invisible barrier.
Only someone physically inside the enclosed garden can unlock its door for
emergency exit without a key. The server rejects crop actions across fences
and movement checkpoints into or out of an enclosed garden when its access
doors are closed. Because checkpoints are periodic and the house and garden
can be crossed between them, a checkpoint from outside to a garden requires
both the front and rear doors to be open. Physical wall/fence collision governs
walking. No new polls, realtime subscriptions or offline penalties.

The migration creates a private RLS-protected garden region registry and adds
12 plot rows to the same existing atomic crop transaction. The original 60
communal plots, lock generation, ownership, items and natural sites are
preserved. The added doors appear in the existing world snapshots. Geometry
and SQL share the coordinate specification in housing-spec.js.

Verification: the complete private house geometry tests, fenced boundary,
walkable entrance and plot reach, NPC route and road clearance, existing tree,
key transfer/rekey, lock separation, forced movement rejection, enclosed crop
sowing/harvest and seed conservation are tested in the existing suites.
