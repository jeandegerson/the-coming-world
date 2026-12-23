# Nature and persistence (v1.68)

The world remembers human actions, but nature does not cease to give.

## Authority and density

The preexisting `tcw.gathering` catalogue contained ~21,000 seeded locations, including 1,224 enabled branch slots and 2,530 enabled stone slots after the 80% scarcity reduction. A pickup formerly renewed the exact same ID/site after a fixed-site cooldown. This migration preserves the enabled counts in each 50 × 50 metre cell (including cells at negative coordinates), every existing object, and existing outstanding cooldowns.

Each enabled natural slot is either available (`ready=0`) or depleted (`ready>0`, absolute elapsed-time deadline). Collection is an atomic update of the source row plus insertion/transfer of its unique physical item; an already depleted or disabled site cannot be collected. Pickups in a cell and species serialize through a per-cell lock. Their deadlines form a staggered queue:

* Stones: mean 30 minutes, range 18–42.
* Branches: mean 20 minutes, range 12–28.
* Chamomile, flowers, mushrooms and other living finds: mean 45 minutes, range 27–63.
* Naturally occurring logs: mean 60 minutes, range 36–84.

Rates are configurable in private `tcw.renewal_config`. High harvest demand is not rewarded with unlimited acceleration. It creates more serialized debt, offering an incentive to explore. No player or calendar timer determines progress.

A renewal exchanges one depleted enabled slot for one unused validated candidate in the same cell, species and habitat. The candidate catalogue reuses the former disabled stone and branch locations, with additional alternatives generated from the scene geometry by `tools/renewal-sites.mjs`. It excludes rivers and shallow water, buildings, bridges, roads, sheltered/intersecting ground, steep slopes and village streets; water-edge stones remain in their own bank habitat, branches need a nearby standing tree. Existing invalid locations are not moved or erased during migration, but are not chosen again. Isolated locations and rooted plants can renew at their original safe site when no alternative exists. If all choices are occupied or unsuitable, the replacement stays due and retries later.

The worker accounts for stationary players using existing 30-second reads as well as saved movement and active boat seats. A small resource cannot renew within 145m of a recently active player, beyond its draw distance. A tree cannot return within 350m. Existing floor items and rings block overlapping renewal. Old cuts remain in the authoritative state until a stable 7–14 day elapsed threshold, and until the trunk site is clear; each subsequent harvest has unique log/branch IDs. Clients restore the original art only on an authoritative cut-map change. Ash thins over the second elapsed day; visible ring stones and all recoverable materials stay.

## Database and performance

No additional client requests, subscriptions, timers, or per-frame resource simulation. The existing state RPC opportunistically runs a bounded worker: at most 48 natural replacements and 12 trees per five seconds, using an advisory try-lock (no wait for another worker). When nothing is due, indexed probes return immediately. Deadlines persist even if the server sleeps; a return read prioritises the local catch-up before showing the world to the returning player. No offline credit beyond a slot's outstanding debt. This is logical elapsed renewal on demand, not a new continuously billed cron service. Candidate rows are finite; no new natural rows are created at runtime. Spatial indexes and regional range predicates keep world queries bounded. Nearby drops continue to use the existing exact-anchor stacking and quantity UI; only 12 models per pile are drawn. Floor and wild JSON protocols remain unchanged.

`tcw.objects.origin` and `source_site` preserve the distinction between harvested nature and human objects. Origin stays with each object through inventory transfers and stacks. Existing objects retain the legacy origin when it cannot safely be inferred. Cropped trees have a source key and unique felling event. The stone ring stores the actual consumed stone IDs/provenance and restores each one on recovery or repair; old rings with no recorded identities recover exactly their remaining count. Moving, crafting or dismantling cannot trigger new natural debt. Existing and new possessions are protected by default, with a separate private `persistence_class` categorizing perishable, durable organic and protected items for a future explicitly designed disposal process. No food or valuable possessions are automatically deleted by this migration; existing crow/food gameplay is unchanged. NPC collection, lost property, and disposal policies remain future design work. Boats, furniture, storage and constructed objects are unchanged.

## Verification

Run `node tools/renewal-sites.mjs` to reproduce the offline scene checks; the bounded seed is embedded in the migration so production requires no extra file or geometry calculation. Run `npm test` for server-side PGlite RPC regression tests and Babylon NullEngine visual/geometry tests. Device heat and network latency require physical iOS/Android profiling; headless/browser tests do not measure temperature. A long-term load test with real concurrent production players is still needed. Rollback: restore the prior frontend if needed; the migration is additive and old frontends receive the same JSON response. Do not roll back world state, objects or cooldowns to a backup. Any future server rollback must preserve the current slot distribution and ring material records.
