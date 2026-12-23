# Nourishment, v1.70

No hunger damage, clock decay or visible meter. Existing and new characters start
at 100. The factor is `1 - maxLoss * (1 - nourishment / 100)`; the server's
`tcw.nourishment_max_loss()` defines the initial 10% maximum. The client's
fallback is in `nourishment.js`. The current safety range is 90–100%; lowering
the maximum requires only the server setting, while raising it would also
require widening the explicit client and server factor validation.

## Rates

| Existing food or drink | Full nourishment |
| --- | ---: |
| Wild strawberries, blackberries, grapes | 10 |
| Apple, pear | 15 |
| Chestnut | 20 |
| Bread | 25 |
| Cheese | 30 |
| Cooked fish | 50 |
| Cooked meat | 60 |
| Meat pie | 80 |
| Garden stew (complete meal) | 100 |
| Ale | 5 |
| Herbal liqueur | 3 |

Raw/non-edible ingredients remain as before. `tcw.food_nourishment` is the
single authoritative definition: amount multiplied by the fraction actually
removed from the existing item (40 s foods or 180 s drinks). The same player
transaction commits the portion and nourishment credit, including stopping,
stowing, dropping or completing a serving. Eating at 100 remains possible.
Only a personal chat receipt is shown for a meaningful consumed portion.

Effort rates in `nourishment.js`:
- Actual sprint movement: 0.05 points per second at full sprint (100 points in
  33 min 20 s continuously); scaled above the jogging band.
- Swimming: up to 0.06 points per second (100 points in 27 min 47 s continuously).
- Committed sword attack: 0.12–0.24 per swing based on charge.
- Chopping: 0.20 per completed blow; a 5–11 blow tree costs 1–2.2 points.

Ordinary walking/jogging, wading, mounts, boat travel, reading, resting,
interaction and eating animations are unchanged. Swimming and sprint speed
scale continuously. Sword timing and force use the factor captured at release;
the server snapshots its stored nourishment at swing registration and applies
fractional damage after the existing partial-block calculation. The local
master-of-arms practice uses the same attack factor, but his own attacks remain
unchanged. Chopping timing, sound and other clients' animation share the factor
captured when beginning that tree. No separate stamina or exhaustion layer.

## Persistence

The additive migration changes only the private TCW schema (player nourishment,
cumulative effort receipt, swing strength and fractional duel scores). The
existing RPC accepts an optional cumulative milli-point checkpoint embedded
in its target field, preserving old callers. The server resolves the same
authenticated player/guest and atomically applies only new cumulative effort;
a failed transaction rolls it back. Normal movement/save/read/actions flush
pending effort; idle characters do not write any nourishment changes. A small
local recovery receipt survives reload or uncertain network acknowledgments.
No extra periodic network stream or subscription. Hidden or disconnected
clients accrue no effort. Older clients still work; they should reload to
participate in the new local performance/drain rules.

This game already uses client-driven locomotion and transient duel animation.
Effort measurement follows that model rather than introducing a fully
authoritative movement simulator; a modified client could omit its effort
report. Food grants and final multiplayer duel scoring are server-authoritative.
As before, one active play session per player is recommended.

## Validation

Full regression suite, five-level real movement and chopping tests, sword
sweep timing/force, server-authoritative fractional scoring, idempotent
checkpoints, disconnect/reconnect and partial food tests. Phone-sized Babylon
browser with mock server exercised actual Eat/Stop and personal chat receipt,
then iPhone/iPad landscape, portrait and desktop layouts. Physical phone
temperature and actual-device FPS are not measured by these tests.
