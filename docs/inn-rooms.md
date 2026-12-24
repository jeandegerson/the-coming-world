# Inn chambers (1.102)

The original inn at (6.5,14) has two small timber-and-plaster chambers in
its existing loft. The original entrance, stair, upstairs landing, ground
floor tavern, adjoining buildings, NPC routines and outdoor geography
remain unchanged. Each chamber has one bed and a fixed 40-unit coffer.

Speak to Agnès near her usual tavern counter and choose **Rooms**.
Rent a free room for 10 gold / 24 elapsed hours, extend it, or check out
early (no refund). The actual iron key works on the separate door and
coffer locks from a bag or key ring; close and lock each separately.
The physical locks remain accessible to a key holder until reassignment;
unlocked rooms and coffers offer no invisible owner-only protection.
Expired rooms can be reassigned after live occupants leave. Checkout or
reassignment changes the key generation and collects belongings left in
the fixed coffer or on the chamber floor into private inn safekeeping.
Recover them from Agnès with **Recover belongings**. An inactive occupant
who remained inside returns on the landing, not inside another rental.
There are no recurring charges, no forced expulsion of connected guests,
and no calendar. Prices and durations are SQL room parameters.

Migration db/inn-rooms.sql adds two private RLS tables for reservations and
claim records, two beds, two immovable coffer objects, four lock rows and
a private escrow item place. Reuses existing player/item locks, provenance,
key ring and key generation, proximity, floor and revision gates. Updates
only on player actions; no cron, realtime subscription or background work.
