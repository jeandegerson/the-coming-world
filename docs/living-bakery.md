# Living bakery (v1.87)

Martin has a real stock of twenty loaves, displayed in two layers on his
counter. The existing purchase RPC transfers exactly one stock object to a
player, so all clients see the same decreasing pile and quantity in trade.
The mountain baker's stock is unaffected. Martin replenishes missing loaves
one at a time in forty-second work rounds (knead, walk to oven, bake, carry,
stack). He stops producing at capacity, pauses for his existing sleep rhythm,
and resumes during working hours. Each loaf is an ordinary item, with normal
inventory behavior. His flour stores are assumed to be part of his ordinary NPC
supplies; he doesn't take players' flour or their oven loaves. A separate rear
oven position visually represents his personal bake without blocking the player's
existing front oven slot. The server locks the same merchant row used by trade
and calculates bounded offline catch-up only during his waking work periods.

Martin lives on the existing second floor, with a bed, coffer and flour sacks.
He walks the existing stair route rather than commuting from his old cottage.
The cottage remains vacant and usable; any pre-existing stored items and
sleeping players there retain their location. No player inventory or world reset.
