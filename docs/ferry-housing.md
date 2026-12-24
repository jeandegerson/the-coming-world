# Ferry cottages (1.103)

Luc's existing housing register now offers **Ferry Cottage** (600 gold)
and **Ferry Lodge** (500 gold). Both are existing unoccupied cottages on
the eastern ferry bank. Their original footprints, roof, windows, hearths,
beds, sideboards and front entries are retained, and each now has an
additional physical rear doorway to an enclosed wooden kitchen garden.
The two open ferry shelters remain public; all ferry routes and landings,
the old paths, NPC routes, trees and natural gathering anchors are retained.

Each garden has nine initially empty planting spots: three turnip, three
cabbage and three leek. Each spot yields one vegetable plus the existing
seed return; normal growth rates and planting controls apply. The carried
house key, including a key attached to a ring, works on both independently
lockable doors. Unlocking the house does not unlock the garden. No extra
key is required. Lock the rear door as well as the front door.

The additive database migration adds two dwelling records, two property
records, four locks, two gardens and eighteen crop records. Existing public
door records are retained for compatibility but no longer control the
actual cottage entrances; the server gates house access using the new
private locks. North-facing gardens use their actual door edge for
the same boundary, crop, item and inside-escape checks as east-facing gardens.
No existing records or resources are removed or reset.
