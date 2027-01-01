# The Coming World
[Enter the village](https://jeandegerson.github.io/the-coming-world/)

Use WASD or arrows and drag the view. On touchscreens drag the left side to walk and the right side to look. Tap a seat or a specific item, then choose an action. Use the bag to hold or stow an item. Nearby chat carries nine metres.

To fish, hold a rod and aim at reachable water. Cast with Fish, wait a random 3–60 seconds for the float to dip and the rod to bend, then press Pull line within ten seconds. Every bite has a 50% chance of yielding a trout; manually cast again after a catch or escape.

Campfires use five stones. Tap the ring after extinguishing it or letting the embers cool, then choose Pick up stones and select how many to remove. Replace missing stones to reuse a partial ring. Loose items of the same kind dropped within half a metre share a pile, and can be picked up by quantity.

## Development
Serve the root with any static HTTP server. No bundler or build step. Use Node 22+ and `npm ci` with the committed lockfile, then `npm test` for the headless Babylon and PGlite checks. Test the actual WebGL view at phone and desktop sizes too. Follow the [adopted design constitution](docs/CONSTITUTION.md) and [development journal](docs/DEVELOPMENT-JOURNAL.md): initially develop on an isolated `dev/` branch and open a reviewable PR; main is the live Pages branch and publication requires the owner's release authorization. Assets are generated from the original procedural definitions, including the Web Audio scores. Engine and Supabase client are pinned on jsDelivr.

* town.js contains the layout, routes, rigs and poses. render.js builds geometry batches and shades the village. actors.js handles moving figures, held objects and playback.
* main.js manages input, collisions, camera and scene lifetime. ui.js handles touch actions and chat. audio.js generates the three soundscapes.
* network.js separates Supabase Realtime movement, ephemeral chat and presence from transactional inventory actions and periodic position checkpoints. Visual broadcasts are untrusted. Proximity is client filtered, so chat is not confidential.
* The world uses Supabase Auth, private character records and server leases for persistent accounts. See [account architecture and cutover](docs/accounts.md). Legacy guest migrations and proof-based claims are compatibility history: never re-enable retired guest APIs or run a fresh-world schema setup against production. The `db/` migration files are historical and feature-specific; do not infer the active migration ledger or apply them alphabetically. Use an isolated database fixture for tests. The browser receives only the intended publishable credentials; privileged data and secrets stay out of Git.
* A failed connection opens a clearly marked exploration preview with no writes. Reload to reconnect. Never treat offline progress as server state.

### Release identity
GitHub Pages expands release.txt from the commit SHA at publish time.
Keep Jekyll enabled. The loader revalidates this small file at startup and
uses its full SHA for every local module and stylesheet URL. The badge
shows the first eight characters of that same SHA. A running tab offers
an update without silently changing builds. Register new modules in
the index import map and run `npm test` before opening a release PR. Verify actual Pages identity after an authorized deployment.

### Mobile regression checks
After `npm ci`, install WebKit on a supported development host with
`npx playwright install --with-deps webkit` and run
`npm run test:mobile-account`. This current account-era test serves the
actual game and pinned Babylon dependency from the checkout, injects a
synthetic authenticated character, intercepts the departure request, and
denies every other unmatched HTTP and WebSocket request. It tests layout,
input cancellation, signed chat success/failure, inventory stability and
local item/portion persistence, including account re-entry.

For an explicitly labelled Chromium-emulation fallback use
`TCW_TEST_BROWSER=chromium PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium npm run test:mobile-account`.
No new package is required by the repository; the executable must already
be available. This also tests two native emulated touch contacts.

The original `npm run test:mobile` script retains the old guest-entry,
seat, purchase, gallery and orchard test cases as migration reference.
It is not a passing account-era release gate; those remaining browser
scenarios must be ported and verified, not silently discarded. Existing
headless geometry and economy checks continue to run in `npm test`.
Neither simulated browser proves live authentication, real server
concurrency, physical Safari keyboard behavior, sustained frame rate or
device heating.
