# The Coming World
[Enter the village](https://jeandegerson.github.io/the-coming-world/)

Use WASD or arrows and drag the view. On touchscreens drag the left side to walk and the right side to look. Tap a seat or a specific item, then choose an action. Use the bag to hold or stow an item. Nearby chat carries nine metres.

To fish, hold a rod and aim at reachable water. Cast with Fish, wait a random 3–60 seconds for the float to dip and the rod to bend, then press Pull line within ten seconds. Every bite has a 50% chance of yielding a trout; manually cast again after a catch or escape.

Campfires use five stones. Tap the ring after extinguishing it or letting the embers cool, then choose Pick up stones and select how many to remove. Replace missing stones to reuse a partial ring. Loose items of the same kind dropped within half a metre share a pile, and can be picked up by quantity.

## Development
Serve the root with any static HTTP server. No bundler or build step. Use Node 22+, npm install and npm test for the optional headless Babylon and PostgreSQL checks. Test the actual WebGL view at phone and desktop sizes too. Push tested files to main for GitHub Pages. Assets are generated from the original procedural definitions, including the Web Audio scores. Engine and Supabase client are pinned on jsDelivr.

* town.js contains the layout, routes, rigs and poses. render.js builds geometry batches and shades the village. actors.js handles moving figures, held objects and playback.
* main.js manages input, collisions, camera and scene lifetime. ui.js handles touch actions and chat. audio.js generates the three soundscapes.
* network.js separates Supabase Realtime movement, ephemeral chat and presence from transactional inventory actions and periodic position checkpoints. Visual broadcasts are untrusted. Proximity is client filtered, so chat is not confidential.
* db/world.sql, db/realtime.sql and db/archive.sql are one-time migrations for a fresh Supabase project. Never run schema setup on page load. Then apply db/guests.sql for game-specific guest identities. Use only the project URL and publishable key in the browser. Guest keys are generated locally and verified by a private database function. Realtime uses public transient events. Retain browser data to return to the same character. The private migration snapshot is deliberately excluded from Git. The live and legacy worlds do not synchronize.
* A failed connection opens a clearly marked exploration preview with no writes. Reload to reconnect. Never treat offline progress as server state.

### Release identity
GitHub Pages expands release.txt from the commit SHA at publish time.
Keep Jekyll enabled. The loader revalidates this small file at startup and
uses its full SHA for every local module and stylesheet URL. The badge
shows the first eight characters of that same SHA. A running tab offers
an update without silently changing builds. Register new modules in
the index import map and run npm test before pushing.

### Mobile regression checks
After npm install, install the WebKit browser with `npx playwright install --with-deps webkit` and run `npm run test:mobile`. The test loads the local game and intercepts database calls and Realtime frames. It checks touch controls, inventory stability during sync, chat success and failure, pickup, seats, landscape, buying and consuming. Confirm actual Safari keyboard behavior, frame rate and delivery between devices separately.
