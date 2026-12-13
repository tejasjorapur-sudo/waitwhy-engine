# 002 Ice to India (v2)

Hidden-physics underdog short, 64.5 s, 1080x1920, 19 shots, narration about 3.85 words a second (v1 was 3.26). Rendered fully in code with the reusable engine (engine3d/director.py + library.py): toon 3D sets, 2D rigs with blended multi-joint acting, lip sync, blinks, Kokoro voice am_michael at speed 1.33, synthesized ambience and SFX. No AI image or video generation.

## Script (244 words)

- **HOOK**: In 1833, a Boston merchant loads 180 tons of frozen pond ice onto a ship headed for India.
- **SETUP**: The crew bets their wages it melts within a week, and he bets his whole business it won't.
- **DOUBT**: The captain laughs, "Sixteen thousand miles to deliver a boat full of warm puddles to India!"
- **DOUBT**: The merchant just smiles, and packs every single block in sawdust he bought cheap from the lumber mill.
- **ESCALATE**: Weeks later they cross the equator, and the deck gets so hot you could fry an egg on it.
- **ESCALATE**: The cook bets 7 days, the first mate bets 13, and nobody bets on the ice.
- **ESCALATE**: The first mate drops a fishing line into the hatch and waits for the fish to swim up.
- **ESCALATE**: One night the cook sneaks down with a lantern to check, and his breath turns to fog.
- **ESCALATE**: He climbs back up very quietly, and says nothing to anyone.
- **TURN**: After four months and sixteen thousand miles, they finally dock in Calcutta's blazing heat.
- **TURN**: The whole crew crowds around the hatch as the merchant pries it open.
- **REVEAL**: Inside sit one hundred tons of ice, still square, still clear, still frozen solid.
- **REVEAL**: You see, sawdust is mostly tiny pockets of trapped air, and trapped air barely carries any heat at all.
- **REVEAL**: So the heat crawls through the sawdust slower than the ship crosses the ocean.
- **BUTTON**: That evening, the same sailors who laughed line up in the street to buy his ice for their drinks.

## True
- The year: in 1833 Frederic Tudor's ship Tuscany carried about 180 tons of New England pond ice from Boston to Calcutta.
- The trip took about four months and roughly 16,000 miles and crossed the equator.
- About 100 tons arrived still frozen. The ice was packed in sawdust, a cheap mill byproduct that insulates because it is mostly trapped air.
- Ice became a sought-after luxury in Calcutta.

## Invented for the story
- The crew's and captain's bets and jokes, the chalkboard odds (7 and 13 days), the fishing-line gag, the cook sneaking down at night.
- The merchant betting "his whole business" on this trip, and the sailors buying ice at the end.
- All characters are our own designs; no names are used.

## Sources
- Wikipedia: Frederic Tudor; Ice trade
- American Heritage magazine: The Ice King

## Files
- video.mp4: one-word captions (Rick's Clips style), 1080x1920
- video-nocaptions.mp4: clean version (follows the prompt's no-captions style sheet)
- video-iphone.mp4, video-nocaptions-iphone.mp4: 720x1280 copies under 7 MB, play on iPhone
- story.py: the story spec (cast, sets, 19 shots). script_data.py: narration. timeline.json: word timings.
- Render: `python -m engine3d.director videos/002-ice-to-india` from the explainer folder (see RUNBOOK.md).
