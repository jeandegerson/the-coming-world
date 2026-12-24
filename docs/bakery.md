# Bakery (v1.85)

Martin's existing bakery has a masonry dome oven with stone hearth, arched
loading mouth, embers and an exterior flue, a kneading board, bowl, crock of
water, sacks, peel and bread counter. The former inn-style seating is
removed to leave the doorway, work aisle and stair free. Martin's deterministic
routine alternates serving bread, kneading, oven work, rounds and returning home.

Hold one Flour, face the kneading table and choose Mix dough. The filled crock
supplies water at the table; it is not a separate portable inventory item.
The 2.8-second gesture is interruptible by movement. One flour becomes one
persistent Dough in the bag and in hand. Hold Dough near the oven and choose
Bake bread. One dough produces two loaves after the existing 15-second
server-controlled bake, continuing after disconnect. Both loaves sit in the open, hollow oven, visibly swelling before becoming bread. The player must pick them up; any nearby player may do so. Oven slots are persistent world objects with the existing cooking deadline and atomic pickup. The next batch can be loaded after both loaves are taken. Pre-update pending batches retain their original delivery. No new table or permission is required; db/bakery.sql extends
the existing atomic, authenticated world action. Both stations reject upstairs
or outside use, an incorrect ingredient and duplicate consumption. The
original trade remains unchanged.
