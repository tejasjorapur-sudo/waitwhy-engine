# Sprint log (overnight, Dec 13): daily videos built with the cartoon-shorts-kit

Every video: true story, each fact checked in 2+ reliable sources; kit rules (SKILL.md); checkers PASS before render;
reviewer subagent on the contact sheet (max 2 fix rounds); flaw_scan; sound.py mix; pushed only to test-renders, never posted.

## Voice fix (applies to 004 and every later video)
Problem (measured on 004): Piper length_scale 0.86 (0.79 on character lines) = 4.37 words/s while speaking; pauses of
0.15 s median between sentences; every sentence normalized to full scale, so the joined take clipped (true peak +0.1 dBTP);
sentence loudness jumped by 7.1 LU. No atempo/time-stretch was involved.
Fix: kit/audio/make_voice_v2.py. Natural pace (length_scale 0.95, the model's default noise 0.667/0.8), pauses 0.30 s
(0.42 s around character lines), no per-sentence normalization, gentle levelling, one gain to -18 LUFS, limiter -1 dBTP.
After: 3.4 words/s, true peak -4.4 dBTP, loudness spread 3.4 LU. Before/after: media/voice-tests/004-before.m4a, 004-after.m4a
(the "after" clip is the slower 1.12 test setting; videos use 0.95 to stay within 55-70 s).
Not tried: other free male voices (huggingface.co is blocked from the cloud session).

## Voice fix, round 2: Kokoro-82M am_fenrir (applies to 006 and every later video)
From the research note voice-fix-2026-12-13: Piper ryan slurs when pushed, the old per-sentence pace fit swung
length_scale 0.57-1.04 in one video, espeak says "nineteen hundred forty-two", and the ryan dataset is CC BY-NC-SA
(non-commercial). New: kit audio/make_voice_kokoro.py, Kokoro-82M (Apache-2.0) via kokoro-onnx, voice am_fenrir, ONE
speed 1.2, one call per line, 0.30 s / 0.45 s pauses, 5 ms fades, years and % as words, stem chain (highpass, de-esser,
2:1 compressor, loudnorm) then -16 LUFS. Mix ceiling now -2 dBTP; 720p copy AAC 128k.
Measured on the re-voice: 004 65.7 s, 005 65.7 s, 006 63.3 s, -16.0 LUFS, true peak -4.1 dBTP.
004 and 005 were approved by Tejas with the Piper (make_voice_v2) voice and are posted from his side, so their pushed
files were left as they are and their kit source was set back to the Piper take; the Kokoro takes are kept as
audio/voice_en_kokoro.wav. 006 is the first video with the new voice. Clips: media/voice-tests/006-before-piper.m4a
(make_voice_v2 Piper) and 006-after-kokoro.m4a.

## 004 · how the Post-it note was invented (first kit build)
- Review round 1 (fix first): giant gold "dome" over heads = a blonde hair style with vol 1.2-1.3 and a wide cap; burst
  unreadable; fingertip touch in the subtitle band; macro hero tiny; sepia church and macro; jar and pads not visible.
- Round 2 fixes: hair toned down; burst camera at chest height with bookmarks flying toward the lens; fingertips at ~40 %
  height; macro hero beside the spheres with the contact line near 45 %; cool church walls, blue cyclorama; shelf reframed;
  bigger pad stack. Round 2 verdict: two quick fixes (book covered the face, hero cut at the edge), both applied.
- Timing now derives from the word clock (shots start 1 f before their line), so re-voicing re-times the whole video.
- Checkers: camera 12 cuts / FOV <= 100 / still runs 0 f; all contacts, feet and clearances PASS; script 232 words, 68.5 s.
- flaw_scan: 193 events; every sheet checked: camera reveal/push-ins, strip peel/press, laugh cycles (intended motion).
- Sound: -14.0 LUFS, -2.0 dBTP, music 19.8 LU under the voice, music drops 0.8 s before the bookmark burst (payoff hit).

## 005 · how the microwave was invented
- Topic picked with adapt/picker.py (score 2.6; runners-up Silly Putty, Velcro, pacemaker). Sources: APS News, IEEE Spectrum,
  History.com, Library of Congress, Lemelson-MIT, Wikipedia.
- Carried over from 004: word-clock timing, music drop before the payoff (the popcorn snow), bigger characters
  (two-shot framing checked so nobody is cut), captions kept off faces (hook bar raised out of the subtitle band).
- Script 225 words (trimmed from 232 so it fits 70 s with the natural voice).
- Checker rounds: cut check failed 3 times (macro waves→dance, hook→pocket, pocket→popcorn were not real jumps) →
  new camera angles; hand-on-bench gap 1.3 cm → actor moved; hand-on-oven gap 15 cm → actor moved closer. Then all PASS.
- Visual fixes from the contact sheet: pocket camera was inside the body → reframed from the left; candy bar too big
  (scale 1.3) and in the subtitle band (target lowered); snow shot too wide; assistant cut at the frame edge.
- Sound: -14.0 LUFS, -1.7 dBTP, music 20.1 LU under the voice, 126 effects, music drop 21.1-22.1 s before the popcorn snow.
- Final: 67.4 s, 1080 copy 69.1 MB, small copy 6.4 MB. Pushed at 04193a7.

## 006 · how Play-Doh was invented
- Chosen by me, not scored by adapt/picker.py: same everyday-object idea type as the picker's pick, with a twist origin
  and a big visual payoff. Sources:
  Smithsonian Magazine, The Strong museum, Wikipedia, Hasbro (2015, 2 billion cans), Fortune (2016, 3 billion).
- New this time: five places (a sooty 1930s living room, the company shop, a nursery classroom, a macro world inside the
  dough, a kids' TV studio). The hook wall is a live canvas: every dough stroke wipes the soot off and the patterned
  wallpaper shows through; the loop replays the same strokes so frame 0 matches the last frame (soot jump 0.000).
- Payoff: the kids' dough city grows from the table to the ceiling (46 blocks, 6 towers), with a clear lane cut through
  it so the "Can we keep it?" close-up sees the kid. Music drops 31.7-32.7 s, right before the city starts to grow.
- Checker rounds: 3 cuts not measured as jumps (hook→roll, kids→keep, keep→name) → new angles; teacher stood 9 cm inside
  the table → moved. Then all PASS: 11 cuts, FOV <= 88, roll 0, still 0.5 %, script 231 words (67.5 s with Piper, 62.9 s with Kokoro).
- Contact-sheet fixes: clean strokes first read as floating planks (the paper was drawn under its own background) →
  fixed so the wallpaper pattern shows; tiny city blocks showed as black specks on the table → hidden until they grow;
  macro and kids shots reframed closer; TV host closer.
- Sound (Kokoro voice, final): -14.0 LUFS, -3.0 dBTP, music 20.2 LU under the voice, 119 effects, no gap over 4 s, hit on frame 0,
  music drop 30.1-31.1 s before the city.
- Reviewer round 1 (fix first, 6 items), all applied before the final render: the city was thin bars below the
  ceiling and hid two kids → 6 fixed towers in a front row that reach the ceiling, 70 wider blocks, camera cranes up and
  back; macro Joe cut by the frame edge → camera recentred; a dotted column in the shop (hidden tower cans drawing their
  ink outlines) → hidden cans moved under the floor; the billions tower was short and off to the side → 400 cans, rises in
  1.1 s past the ceiling, moved to the middle; "homes burn coal" had Joe tiny and the smoke hidden in the ceiling →
  closer camera, smoke now rolls out of the stove toward the wall; floating purple chair seat removed.

## What I'd fix next
- Done: a better male voice (Kokoro am_fenrir, from GitHub release files, no huggingface needed).
- 40-50 s scripts (about 150-170 words with Kokoro at 1.2) and a payoff-first opening shot from 007 on.
- Faster contact-sheet loop: stills are ~1 s/frame with software WebGL; a GPU environment would cut render time ~10x.

## Cadence from here
Tejas switched from the overnight sprint to the normal cycle: one video per day, pushed to test-renders, posting on his
side. Every video keeps the ducked music bed under the narration (about 20 LU under the voice, ducking while speaking).

## Views check (Dec 13, Buffer metrics relayed from Tejas's posting chat; YouTube not refreshed yet)
| Video | Length | IG views / avg watch | TikTok views / avg watch | Comments / shares |
|---|---|---|---|---|
| 001 Super glue | 71.8 s | 1,551 / 25.4 s (26 likes, 2 saves) | 561 / 22.5 s (34 likes) | 0 / 0 |
| 002 Slinky | 72.1 s | 1,508 / 29.0 s | 129 / 22.0 s | 0 / 0 |
| 003 Bubble wrap | 68.4 s | 1,385 / 22.5 s | 114 / 19.7 s | 0 / 0 |
Reading: viewers leave at about 20-29 s, so only about a third of each video is watched; the payoff (placed in the second
half) is never seen by most people; the caption question gets no comments because it is not in the video itself.

## Rule changes for 007 onward (and why)
1. Length 40-45 s (about 140-155 words with Kokoro at 1.2): the average watch is ~25 s, so a shorter video is watched a
   larger share and loops sooner.
2. The visual payoff in the first 1.5 s, and the most surprising fact before 15 s: most viewers are gone by 25 s.
3. A new visual beat or twist line every 5-7 s (no shot or line longer than ~7 s without a change): the drop-off sits
   around 20 s, where the old scripts had their longest explanation stretch.
4. The spoken last line is a one-word or either/or question about the story (e.g. "Keep it or toss it?"), and the last
   shot loops back to the opening shot: 0 comments so far, and a spoken, easy-to-answer question is the cheapest test.
   Note: this is a question about the story, not a "like/subscribe" call to action, so it stays within the kit's no-CTA rule.
5. Checker windows change with it: script 135-160 words, duration 40-45 s (checks.ts per short).
Metric to watch on 007+: average watch as a % of length (now ~35 %), and comments per 1,000 views (now 0).

## Overnight Dec 14: 007, 008, 009 in the 007+ format (Kokoro am_fenrir at 1.25, own music bed per video)
| # | Story | Length | Payoff on frame 0 | Surprise | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 007 | Silly Putty: wartime rubber goo, $147 loan, eggs, a quarter million in 3 days | 44.1 s | egg avalanche, goo egg held up | "Hit it hard, it shatters" (16 s) | "So, failed rubber, or the best accident of the war?" | a7d6362 |
| 008 | Velcro: burrs on the dog, microscope, Lyon weavers laugh, nylon under infrared, ten years, Apollo | 42.7 s | dog covered in burrs, burr held up; a shoe strap rips open at 2.3 s | the microscope (12.5 s) | "So, genius, or a man who really hated burrs?" | 6151dc4 |
| 009 | Pacemaker: wrong resistor 1956, the box pulses, wall-plug pacemakers, $2,000 and a barn, 50 by hand, 1960 | 43.5 s | a crowd with a red light ticking in every chest | "Blip. Pause. Blip. Pause." (13-15 s) | "So, lucky fumble, or genius in disguise?" | (below) |
Checks: every video passes checks.ts (camera 11-12 cuts, all declared cuts measured, contacts, clearances, 135-160 words,
40-45 s, last line a question, loop camera ≤ 3 cm). Mixes: -14.0 LUFS integrated, true peak ≤ -2 dBTP, music ~20 LU under.
Reviewer subagent, one round each with all items fixed:
- 007: hook frame and held egg too small, goo visible before mixing, magazine hidden, macro empty, orders man tiny.
- 008: strap close-up unreadable, burr hidden on frame 0, microscope blocking the nylon proof, Apollo gear not visibly
  stuck, the fray too small, the buyer in front of the weavers' sign.
- 009: dull crowd lights and pale pacemaker on frame 0, plug shot unreadable, patient faceless, the board of ten hidden,
  the box over his mouth, the jar too small, the trash bin blocking the aside.
Music: each video now gets its own key and tempo (007 C 100 bpm, 008 F 112 bpm, 009 A 96 bpm), so the bed is not
the same tune every day. Fact-check: every fact in 2+ sources. Where sources disagree (Velcro patent year 1954/1955,
pacemaker first patient's survival 10 or 18 months, whether he quit his job), the script leaves the detail out.
Posting: none from this session; Buffer stays with the channel side.

## Daily Dec 14 (scheduled): 010
| # | Story | Length | Payoff on frame 0 | Surprise | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 010 | Christmas lights: candle fires, 1882 Edison partner hand-wires 80 red/white/blue bulbs, the tree spins, a reporter, a toy for the rich, White House 1890s, 1903 pre-wired sets and rentals | 44.6 s | a man beside a turning tree lit with 80 bulbs | a tree catches fire (12 s), then it spins (21 s) | "So, genius, or the world's first show-off?" | a32283c |
Checks: checks.ts PASS (11 cuts, all measured, clearances inventor/reporter/family/clerk/buyer, 147 words, loop camera ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in D at 104 bpm, 1 s drop before "bucket".
Reviewer subagent, 1 round, all 6 items fixed plus the optional one: a ceiling lamp poking into the hook and loop, reporter
merged with the inventor, see-through lab bulb, hook and candle shots too tight, the rich family's tree on the door, bucket cropped.
Fact-check: every fact in 2+ sources; the White House year (1894 or 1895) is given as "the 1890s".
Posting: none from this session.

## Daily Dec 15 (scheduled): 011, first video with the Dec 15 research changes
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 011 | Super Soaker: 1982 water heat pump on the bathroom sink blasts across the room, NASA rocket scientist on the Jupiter mission by day, pipe-and-soda-bottle guns at night, toy companies pass for years, Power Drencher renamed Super Soaker, over $1 billion | 43.9 s | a water jet across the bathroom + headline "A rocket scientist's bathroom leak" (0-2.4 s) | "But that's not the weird part" at 15.0 s | "So, rocket science, or lucky leak?" (on screen as one card) | ee5c9bd |
What changed (FORMULA.md "Build changes for 011 onward"): first shot 2.4 s (was ~6 s); 3 cuts + push-ins in the first 10 s;
static headline 0-2.4 s at 23 % height with a yellow keyword; second hook at 15 s; every shot has a character or a hand
acting (the 1 s valve insert is his hand on the valve); captions 92-100 px, white with a 16 px black stroke, keyword yellow,
at 66 % height; the last question as one on-screen card.
Not done: 160-175 words. The voice script refuses Kokoro speed above 1.3 ("slurs"), so 160+ words run past 45 s; 011 has 153.
Checks: checks.ts PASS (12 cuts, all measured; first shot 2.40 s; clearances pump/sink/bench/desk/pool; 153 words; loop ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in G at 116 bpm, 1 s drop before the second hook.
Reviewer subagent: 1 round, "fix first", 6 items + 1 minor, all fixed: headline over his face, the valve insert with no hand,
the lab shot cutting him in half, an invisible soda bottle, the inventor out of the office frame and a tiny box, the dribble
beat with no visible dribble; the yard kid cropped.
Fact-check: every fact in 2+ sources. Left out: launch year (1989/1990), first-year sales, the $73M Hasbro award (Nerf, not Super Soaker).
What to fix next: words (find a voice setting that fits 160+ words in 45 s, or accept ~150); test a 2-word headline.
Posting: none from this session.

## Daily Dec 16 (scheduled): 012
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 012 | WD-40: 1953, a three-person San Diego company wants to stop rockets rusting; tries 1-39 fail, the 40th formula works and names it (Water Displacement, 40th formula); Convair sprays the Atlas missile skin; workers sneak cans home; spray cans in stores; never patented, the handwritten recipe sits in a San Diego bank vault and moved under armed guard | 44.5 s | a rusty gear sprayed clean + headline "IT TOOK 40 TRIES" (0-2.4 s) | "But that's not the weird part" at 17.2 s | "So, genius chemist, or very stubborn one?" (on screen as one card) | ff331a9 |
What changed: same Dec 15 build rules as 011. New in the kit: make_voice_kokoro.py speaks "WD-40" as "W D forty" (timing and
pronunciation were off). 152 words, again capped by the 1.3 speed limit.
Checks: checks.ts PASS (12 cuts, all measured; first shot 2.40 s; roll ≤ 1.33°/f; clearances bench/missile stand/counter/pedestal; loop ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in E at 108 bpm, 1 s drop before the second hook.
Reviewer subagent: 1 round, "fix first", 6 items, all fixed: the forty shot cutting the board and the chemist, a tiny flask 40,
the sneaked cans out of frame and EXIT cropped, vault guards sliced and a tiny notebook, the fails framing, a caption on a
partner's chin. A fix moved the fails camera so the fails→forty cut stopped measuring as a cut; the whip now starts from the right.
Fact-check: every fact in 2+ sources. Left out: the inventor's name (sources disagree; the hook's "he" is an unnamed cartoon
chemist), the aerosol launch year, the 1969/1970 renaming year.
What to fix next: the whip's first 9 frames show only a shelf; try a whip that lands on a hand.
Posting: none from this session.

## Daily Dec 17 (scheduled): 013
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 013 | Bubble gum: 1928, Walter Diemer, 23, an accountant at a Philadelphia gum company; the company's 1906 try stuck to everything; he mixes batches after work, one stretches; pink was the only food coloring on hand; 100 pieces at a penny sell out the same day; Dubble Bubble passes $1.5 million in year one; no royalties | 43.9 s | a pink bubble + headline "WHY GUM IS PINK" (0-2.4 s) | "But that's not the weird part" at 16.7 s | "So, happy accident, or pink genius?" (one card, at 75 % height to clear the bubble) | ab81ade |
What changed: voice back at the trigger's speed 1.2 (145 words fit in 44.2 s, so no speed cap this time). Last caption card moved to
75 % height. Kids at 0.75 scale. Music drop right before the payoff (the bubble), not before the second hook.
Checks: checks.ts PASS (12 cuts, all measured; first shot 2.40 s; roll ≤ 2°/f; clearances table/desk/vat/counter; 145 words; loop ≤ 3 cm).
Mix -14 LUFS, peak -3 dBTP, own bed in D at 112 bpm, 20.4 LU under the voice.
Reviewer subagent: 1 round, "fix first", 8 items, all fixed: the no-royalties shot (boss cropped, Walter tiny), the bubble hiding his
face, no visible pour, a wide office shot, Walter cut in the store and no empty jar, the rack insert, wide kids shot, the last caption on the bubble.
Fact-check: every fact in 2+ sources. Script fixes from the check: "His company already tried" (Frank Fleer died in 1921), "most" not "almost all".
Left out: the test date (August or December 1928), salesmen taught to blow bubbles (one source only).
What to fix next: the royalty shrug reads small; the pot's pink surface is hard to see from the dye camera.
Posting: none from this session.

## Daily Dec 18 (scheduled): 014
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 014 | Teflon: 1938, Roy Plunkett tests a refrigerator gas at DuPont; a tank releases nothing but is too heavy to be empty; opened, a slippery white powder; nothing sticks, acid can't eat it; Manhattan Project seals; a French engineer's fishing gear, his wife Colette's idea for pans; Tefal = Teflon + aluminum | 43.8 s | powder pouring from the open tank + headline "THE TANK WASN'T EMPTY" (0-2.4 s) | "But that's not the weird part" at 16.8 s | "So, lucky accident, or slippery genius?" (one card at 75 % height) | c770d6d |
What changed: research topic order (Teflon, "opened" not "sawed"). Voice at speed 1.2; the first draft ran 45.0 s so one line was cut
to 149 words / 43.8 s. Music drop before the payoff reveal (the powder), at 13.6-14.75 s.
Checks: checks.ts PASS (12 cuts, all measured; first shot 2.40 s; clearances bench/stove/counter; 149 words; 1 character line; loop ≤ 3 cm).
Mix -14 LUFS, peak -3 dBTP, own bed in G at 104 bpm, 20.3 LU under the voice.
Reviewer subagent: 1 round, "fix first", 8 items, all fixed: kitchen two-shot too wide and the egg tiny (pan 1.6x, camera at chest
height), the tank close cropping Roy, no visible seal at the plant (bigger white gasket in his hands), buyers not grabbing,
the egg insert with no face, Roy cut in the tank shot, a wide 1938 shot, a thin fishing line.
Fact-check: every fact in 2+ sources. Left out: his age, the Tefal year (1954-1956 varies).
What to fix next: the shop buyers' pans read small; the fishing shot does not show the coating.
Posting: none from this session.

## Daily Dec 19 (scheduled): 015
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 015 | Saccharin: 1879, Constantin Fahlberg works on coal tar in Ira Remsen's lab at Johns Hopkins; his dinner rolls taste sweet from a chemical on his hands; he tastes everything on his bench; one compound is hundreds of times sweeter than sugar; he patents it without Remsen ("Fahlberg is a scoundrel!"), builds a factory, gets rich; WWI sugar shortages; Theodore Roosevelt uses it | 43.4 s | he bites a roll, sparkles on his hands + headline "HIS HANDS WERE SWEET" (0-2.4 s) | 16.2 s "But that's not the weird part" | "So, genius chemist, or lucky taster?" | 34f4540 |

What changed: research topic order (saccharin, "chemical on his hands" not "didn't wash"). Voice at speed 1.2; the first draft ran 45.7 s
with the second hook at 19 s, so lines 2 and 4 were cut to 136 words / 43.8 s, second hook at 16.2 s. Music drop before the payoff
("hundreds of times sweeter"), at 21.2-22.3 s. Hook regex in checks.ts now accepts "bit".
Checks: checks.ts PASS (12 cuts, all measured; first shot 2.40 s; clearances table/bench/tub/counter/desk; 136 words; 1 character line; loop ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in A at 100 bpm, about 20 LU under the voice.
Reviewer subagent: 1 round, 8 items, all fixed: patent paper low and cut by the caption, Remsen cut at the edge, no tablet into the cup,
hands insert too tight, the beaker not in his hand, Fahlberg cut in the bath shot, shop buyers blocking the clerk, tar shot cropped.
Fact-check: every fact in 2+ sources. Left out: the 1878/1879 dispute, the cigarette version, patent years.
What to fix next: the tar pot reads as a dark blob; the hands insert is mostly wall.
Posting: none from this session.

## Daily Dec 20 (scheduled): 016
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 016 | Kleenex: WWI cotton shortage, Kimberly-Clark's crepe paper Cellucotton for bandages and gas mask filters; postwar surplus; 1924 sold as a cold cream remover; customers blow their noses in it; "the handkerchief you throw away", "Don't carry a cold in your pocket"; the pop-up box; a generic word | 43.2 s | she wipes her cheek with a tissue, a gas mask on the wall + headline "MADE FOR GAS MASKS" (0-2.4 s) | 16.7 s "But that's not the weird part" | "So, makeup towel, or nose rag?" | 58a98eb |

What changed: research topic order (Kleenex, the 60 % survey myth left out). Voice at speed 1.2, first take 144 words / 43.6 s.
Music drop before the reveal ("what they really do with it"), at 22.1-23.3 s. New fix in world.ts: lookAt targets are converted
from place-local to world (the gas mask and tissue were facing the wrong way). Hands that touch the face need front ≥ 0.85 D (the head is big).
Checks: checks.ts PASS (11 cuts, all measured; first shot 2.40 s; clearances vanity/roller/bales/desk/bin; 144 words; 1 character line; loop ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in D at 96 bpm, about 20 LU under the voice.
Reviewer subagent: 1 round, 8 items, 7 fixed (whip framing, crowd width, street bin framing, mill framing, pop-up pull, insert,
caption on a face by lowering the camera); the last card wrap left as is.
Fact-check: every fact in 2+ sources. Left out: the survey myth, the pop-up box year, the nurse story.
What to fix next: the cold cream blobs never read on her face; the crowd shot is small.
Posting: none from this session.

## Daily Dec 21 (scheduled): 017
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 017 | Popsicle: 1905, 11-year-old Frank Epperson leaves a soda with its stirring stick outside on a freezing night; 17 years later a fireman's ball (1922), Neptune Beach amusement park (1923), the "Epsicle" patent (1924), his kids call it "Pop's 'sicle", he sells the rights (1925) | 41.9 s | the boy holds up the frozen soda on its stick + headline "FROZEN BY ACCIDENT" (0-2.4 s) | 15.9 s "But that's not the weird part" | "So, genius kid, or forgetful kid?" | 6c209ee |

What changed: the research topic list is used up, so this topic is new (not in STORIES.md). Voice at speed 1.2, first take 136 words / 42.3 s.
Music drop before the 1922 reveal, at 18.4-19.5 s. New: the kids use the kit's actor scale (0.72) with joints(..., sc) for props;
the porch light dims and goes blue at "That night" (per-frame light override in world.ts).
Checks: checks.ts PASS (12 cuts, all measured; first shot 2.40 s; clearances rail/table/stall/desk; 136 words; 1 character line; loop ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in F at 108 bpm, about 20 LU under the voice.
Reviewer subagent: 1 round, 8 items, all fixed: patent paper behind his head, the freeze not reading, no handshake, the stirring
stick floating, firemen not grabbing, kids adult-sized, a lamp on the porch, a floating pop.
Fact-check: every fact in 2+ sources. Left out: the city (Oakland vs San Francisco), Joe Lowe's name, the sale reason.
What to fix next: night on the porch is subtle; "by the sea" is Neptune Beach on San Francisco Bay.
Posting: none from this session.

## Daily Dec 22 (scheduled): 018
| # | Story | Length | Payoff on frame 0 | Second hook | Last line (loops to frame 0) | Commit |
|---|---|---|---|---|---|---|
| 018 | Safety pin: 1849 New York, Walter Hunt owes a draftsman $15, twists a piece of wire for about three hours into a pin with a coil spring and a clasp; patent 6,281 (April 10, 1849), sold for $400, pays the $15 and keeps $385, the pin makes others a fortune; years earlier he built one of the first sewing machines and never patented it, another man (Howe, 1846) did and got rich | 42.2 s | Walter holds up the new pin under an "I OWE $15" note + headline "MADE TO PAY A DEBT" (0-2.1 s) | 17.6 s "But that's not the weird part" | "So, genius, or the worst businessman ever?" | 7e585a7 |

What changed: a new topic (not in STORIES.md). Voice at speed 1.2: the first take was 134 words, so 3 words were added (137 words / 42.5 s).
Music drop right before "The safety pin", at 15.9-16.5 s. New: a safety pin prop (coil tube + legs + hood, the pointed leg snaps
shut on "safety"), an old sewing machine prop (bobbing needle, turning wheel), a coin vault, money bags.
Checks: checks.ts PASS (11 cuts, all measured; first shot 2.07 s; clearances bench/desk/pile/counter/wall; 137 words; 2 character lines; loop ≤ 3 cm).
Mix -14 LUFS, ceiling -2 dBTP, own bed in G at 104 bpm, about 20 LU under the voice.
Before review: 3 camera fixes so every declared cut is measured (the insert and door shots), and the insert aimed at the real pin hand.
Reviewer subagent: 1 round, 8 items, 7 fixed: the pin too small in the hook and loop, the hero pin under the caption, the twist wire
too thin and the head cut off, the insert fist, the heads cut off in the sale, the NEW YORK sign cut off, the vault framing and pin rain.
Not done: item 8 (optional: a bill flicked away on "Pays the fifteen").
Fact-check: every fact in 2+ sources. Left out: the buyer's name (W.R. Grace vs George Arrowsmith), Howe's name, the reason he skipped the sewing machine patent.
What to fix next: "Pays the fifteen" has no picture of its own; the twist smoke is light.
Posting: none from this session.
