# Account and character release candidate (v1.88)

## Before production cutover

1. The existing project has email/password signup enabled and autoconfirm
   disabled. Confirm the dashboard's Authentication → URL Configuration
   includes `https://jeandegerson.github.io/the-coming-world/`. Add this URL
   without replacing other applications' URLs.
2. Verify that a custom SMTP service is configured, or configure one with
   an authorized sender. Supabase's built-in sender is team-address-only
   and rate-limited; do not assume it is suitable for public registration.
   Test registration and a recovery email to an authorized real inbox.
   Users can also paste the original verification/recovery link in the game;
   the app validates the URL/project and sends the token hash to Supabase
   directly, avoiding an incorrect redirect.
3. Apply `db/accounts.sql` first. It is additive and leaves unclaimed guest
   accounts playable in the current game. It blocks old APIs from any
   claimed traveller. Review the row counts; do not remove guest proofs.
4. Merge the candidate branch into main after successful actual mail and
   login tests. Verify the Pages build. Apply `db/account-cutover.sql` only
   after v1.88 is served. This retires legacy guest creation and access,
   not the guest data itself.

Rollback: keep the migration and claim protection; reverting the frontend
without the account client would not serve already-claimed characters.
Do not regrant the old API to claimed characters. Before a public cutover,
retain v1.87 for unclaimed travellers and keep the candidate on a branch.

## Identity and persistence

- Supabase Auth owns verified account emails and password sessions. The
  separate private `tcw.characters` table stores a unique case-insensitive
  name and finite appearance options, associated with an existing player
  record and permanent public character ID. The existing account field
  maps an auth UUID; its unique index implements one character per account
  without tying item ownership to the account UUID. A future selector can
  relax the index and choose the active player record.
- On creation, a local browser's existing 256-bit guest proof may explicitly
  be claimed. This retains the exact player ID, inventory, gold, position,
  world-object ownership, and other state. A different account cannot claim
  the same traveller. If no proof is available, the old data remains in the
  world; ownership cannot safely be inferred.
- Fresh characters start at the existing southern gate, with 20 gold.
  Existing inventory and movement RPCs remain authoritative; no client can
  create or set a gold amount or arbitrary inventory. Existing mount, boat,
  bed, held-item and activity recovery is reused. A local seating pose or
  old device-only tower checkpoint may fall back to standing at a saved
  safe location. No offline hunger, ageing or login rewards.
- Authentication, character and lease tables are private/RLS enabled. The
  lease lasts 45 seconds without renewal; authenticated clients refresh
  periodically, and logout/final checkpoint releases the lease. All
  account gameplay mutations require the matching lease proof. A second
  device is refused while the first holds its lease. Each lease also stores
  an ephemeral public P-256 key. Each real-time move, nearby chat and
  interaction event is signed by the nonextractable browser private key;
  peers accept only the registered public key, generation, timestamp and
  monotonically increasing per-event sequence. Public directory snapshots
  contain only character ID, name, look, lease generation/key/expiry,
  never email, account UUID or lease proof.
- The menu does not load the full world. The creation room uses the same
  rig, clothing geometry, colors and idle animation as the playable avatar.
  The preview supports touch rotation/zoom and portrait/landscape layouts.

## Verification

Database tests exercise the actual installed game SQL sequence in PGlite
with simulated verified and unverified Auth identities. They cover duplicate
names, malformed appearances, guest migration, inventory conservation,
new character creation, old endpoint protection, session conflict,
explicit departure, timeout and cross-device return. Cryptographic
network tests reject spoofed, replayed and tampered move/chat packets.
Browser-sized Chromium tests use mocked email/Auth responses, verifying
forms, recovery, the real 3D model preview, session restoration, entry and
logout. Actual email receipt, public SMTP configuration, production redirect
and physical iPhone/iPad testing remain release gates.
