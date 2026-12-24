# Private housing (v1.96)

Ownership is a record. Actual access is the state of a door or chest and a physically carried key. A house has no invisible owner-only barrier. Unoccupied homes begin open and may be explored before purchase. A purchase does not remotely close or lock the house. No rent, resets, offline progression, eviction, or decay.

## Seven dwellings
Luc, the existing scribe, keeps the steward's register at his library station in the original village. Speak to him there and select **Houses**. The register describes available homes and their prices; it also lists your purchased properties. The physical locations remain accessible for visits, without teleportation.

| Dwelling | Location | Price |
|---|---|---:|
| Eastwood Cottage | Woodland edge east of the boatyard | 300 |
| North Lane House | West of main street, near north gate | 500 |
| Old Baker's House | East of main village street, south of square | 500 |
| West Court House | West courtyard, south house | 800 |
| Pear Court House | West courtyard, north house | 800 |
| Garden Lane House | Northern west lane | 800 |
| South Field Farmhouse | South of wheat fields, along ferry road | 1200 |

Five existing dwellings were genuinely vacant; no resident was moved. Two new furnished cottages have their own accessible beds, hearths, tables and road approaches. Both are on dry ground outside grazing routes and persistent tree anchors. Existing lofts, stairs, cutaway and furniture are retained. The farmhouse has a sheltered garden, presently decorative rather than an additional private cultivation system.

## Keys, locks, and storage
At the village blacksmith choose **Locksmith**. Small and large lockable oak chests cost 40 and 80 gold; capacity 40/100 individual item units. They include their keys. Keys are individually named and actual iron objects. A key ring costs 5 gold and contains up to 24 discrete attached keys in one inventory slot. The bag card opens its key list; **Attach** and **Remove** preserve identity. Hold/stow or drop a ring just like another item; keys inside a ring work only when the ring is in the carried bag. Loose keys and rings can be placed in open chests or shared by dropping them.

A locked door or chest needs the corresponding current key, whether loose or on a carried ring. Unlock, open, close and lock are distinct. Exterior doors can be unlocked from the inside without a key. Close/lock protects occupied door thresholds. To share access, forge a duplicate at the smith for 10 gold. To recover access after loss, the registered owner can replace a lock for 25 gold; every earlier key generation stops fitting. Replacement does not change the actual open/closed state.

Hold a purchased empty chest and **Place** it on unobstructed dry ground. Look at its physical lid to open, close, lock or unlock. **Contents** uses the existing inventory layout and quantity slider. Anybody physically beside an unlocked, open chest can take or store items. Only its registered owner may move the empty, closed-unlocked chest; chests cannot nest. Portable objects left on a home's floor remain ordinary discoverable world items and can be taken by someone who enters. Fixed furniture is not removable. Property resale and ownership transfer, extra furniture markets, and lockpicking are not introduced.

## Authority and persistence
Additive migration: private RLS tables tcw.housing_locks, tcw.housing_properties and tcw.housing_keys, plus housing_parent and indexed container places on existing tcw.objects. Existing item rows and foreign-key identity are retained. Key generation, bag/ring ownership, property sale, lock replacement, placement, access and transfers are part of the authenticated character-session transaction; competing actions lock the player/object/lock rows and validate current state. Property positions and doorway thresholds are shared between the geometry and SQL. Ordinary floor pickup/drop and legacy bed/coffer access also check private house boundaries. Nearby snapshots expose contents only when the chest is open and the player is physically in reach, with visible legal-owner and key-possession flags scoped to that character. Existing signed world-change notifications refresh other clients. No new polling or channels.

Existing movement checkpoints and server distance/floor/house-boundary checks underpin the authority; exact 3D wall collision and visual line of sight are still handled by the client. In the local test database two paired requests are exercised but actual Postgres row locking is the production concurrency mechanism.

Tests: authenticated DB regression including two players competing for a property, lock states and interior escape, duplicate/replaced keys, ring and chest transfers, reconnect and direct table access denial; geometry checks all seven houses and their road/door/bed/loft/cutaway; actual model/icon and mobile browser controls. Browser emulation is not a real physical iPhone heat/FPS measurement.
