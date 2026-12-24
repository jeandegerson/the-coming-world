# Village gardens and churchyard (v1.94)

The churchyard extends along the east wall of the village church towards the river. Seven original graves remain in place; eleven additional graves, low masonry, a communal cross and three open entrances were added. Original tree, resource and path anchors are unchanged.

v1.95 relocates the three communal vegetable fields to the original cultivated enclosure east of the southern lane (around x=10.6, z=-17.6), with 20 individual planting spots in each. Look at a mature plant to harvest one vegetable and two seed portions. The 33 additional spots begin empty; the 27 original crop states are retained. Look at an empty bed to sow one matching seed from the bag. Some mature crops and young plants are present initially; the monastery gardener also sells seeds. The monastery kitchen buys produce. Raw vegetables may be eaten through the usual food action.

Turnips mature in 12 minutes, cabbages in 16 and leeks in 20. Each bed has a fixed crop type; no watering is needed in this rainy village. Growth is a local biological process computed from timestamps, with no daily reset or penalty for disconnection. The beds are communal, so any inhabitant may harvest ripe produce; crops remain ripe until picked. The new items use ordinary inventory, stacks and existing nourishment (15, 20 and 15 points respectively).

The private crop table has 60 authoritative rows. Authenticated actions validate the player position, current session/inventory revision, seed ownership, and maturity, lock a single bed, and mutate the inventory and bed in one transaction. Nearby snapshots contain only small timestamp/state rows; no per-frame database updates, separate subscriptions or extra network polling. Plants appear in three discrete growth states and are culled beyond the field region.

The migration is additive and does not reset existing items or natural resources. The previous frontend can ignore the new crop state; retain the migration and crop data on any rollback after players have started cultivating.
