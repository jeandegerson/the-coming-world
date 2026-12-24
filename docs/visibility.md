# Selective architectural visibility

## Reference

Jagex describes RuneScape's Remove Roof system as grouping architecture and revealing those groups based on the character's location and the corridor from the camera to its focal point. The official graphics options additionally distinguish selective roof removal, smooth camera fade and canopy fading. Sources: [RuneScape Client API — Remove Roof](https://developer.runescape.com/rs/game/world.html#removeroof) and [RuneScape graphics settings](https://support.runescape.com/hc/en-gb/articles/207223015-RuneScape-graphics-settings).

The Coming World implements its own three-dimensional version, retaining the normal third-person camera, collision and existing art:

- Occupied building: reveal the near enclosing facade, roof, and upper storeys, leaving the occupied floor, stairs and railings intact. Structural stairs are visually protected even as they cross the upper-floor cutoff.
- Intervening building: if the finite camera-to-player corridor crosses a different building's actual footprint and vertical volume (including when the camera is inside), reveal that complete building group above its ground slab. This prevents walls, furnishings, stairs and other inside layers from blocking an outdoor player. Associated dynamic objects are locally masked in the same volume.
- Buildings outside the corridor, behind the player or below the camera path are untouched. On leaving the corridor, architectural opacity restores immediately.
- Non-architectural obstacles continue to use the 15-ray majority-of-character test from v1.72. Camera angle, walking distance and gameplay collision are independent of these view changes.
- Rendering is local; there are no world-state, database or network changes. The survey is bounded to registered building footprints and reuses the existing scenery mask and fade update.

Covered regression cases include the camera physically inside a building with player outside, full intervening-building group, ground restoration, occupied stair protection, overflight, neighboring facades, multi-floor cutaways and the prior forest/occlusion scenarios.
