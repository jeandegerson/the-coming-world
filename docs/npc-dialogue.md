# NPC dialogue — v1.69

All 55 residents plus the existing smith and sword master use stable character ids.
No people or houses were added. The original village has no dedicated guard or librarian:
Matthieu (cloister monk) carries the book-oriented lines, while the forester and distant
keepers/steward carry practical travelling observations. Existing generic regional resident
labels now have individual names. There are no rewards or new quest affordances.

- `dialogue-lines.js`: individual normal/rare text collections; add lines by stable NPC id.
- `dialogue.js`: session-bounded selection, arbitration and short absolute-time pose overlay.
- Existing focus/reach/line-of-sight rules and action rows. Sleeping residents, communal
  monastery activities and active duels are not interrupted. Monks walking between duties
  glance towards speakers rather than disrupt the common schedule.
- Five-second cooldown both for the speaker and for the addressed NPC. No consecutive
  identical phrase. Rare lines have 5% chance after 90 seconds without an encounter with
  that NPC; at least ten minutes between rare lines from the same NPC. Regular conversations
  do not roll the rare chance when spammed.
- The existing Supabase Realtime channel carries one typed `npc-talk` broadcast (plus the
  usual immediate movement sample) per interaction. No new DB requests, tables, writes,
  subscriptions or external AI. Receivers validate stable ids, phrase keys, source samples,
  position and range; only listeners within the original 9 m radius see the attributed
  chat line. Nearby clients arbitrate competing requests in a 600 ms window, using
  timestamp then sender id. No replay after the short window and duplicates ignored.
- The bounded, ephemeral model follows the existing best-effort nearby chat transport:
  a disconnected client or a delivery delayed beyond the arbitration window can miss a line.
  Late arrivals need not replay conversations. A new browser session does not retain
  dialogue history; this is not a persistent quest or world-state system.
- Ordinary walking routines pause briefly and return gradually to their shared clock;
  no route, schedule, inventory, save, trade or combat state is overwritten. Smith work
  temporarily stops, and the sword master has a social stance only when not fighting.

Regression: roster coverage, phrase validity, cooldown/rare selection, ordered concurrence,
bounded pose, routine resumption, contextual controls, nearby transport and responsive UI.
