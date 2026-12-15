# Wait, Why? formula (Dec 12, 2026)
Copied from the structure of pages doing this now (zackdfilms, mr omi's reference channel, neuronvisuals,
speedy_devv, scroll.engineer, Minute Zero). Structure and style only: never their scripts, footage, characters or audio.

## The one format (Dec 13; from a creator's study of 3,098 Shorts from 47 channels, Tejas pasted the transcript; that creator's claims)
- In that study, which channel posted a short explained about 77% of the view differences; the
  animation style did not separate winners from losers, the idea did. Winners repeat one format a viewer
  gets in one second, with a new idea every time. Losers switch topics and styles or retell famous stories.
- Our format, every video: **the hidden story behind something you use every day, or a real underdog who
  beat the experts with one hidden trick.** No famous, overdone stories (no Titanic, no Edison vs Tesla).
- The first frame decides whether a short escapes the ~1K-view wall. Shot 0 shows the craziest visual
  moment of the story (the payoff image), readable with the sound off, while the hook line plays; the
  story then rewinds to explain it.
- Length: as long as the story needs, no padding. We stay just over 60 s only because TikTok Creator
  Rewards needs videos over 1 minute; cut any line that drags.
- Posting time, day and frequency made no measurable difference in that study, and breaks were not punished.
  The 7-day-monetization creator says the same: each video is judged on its own, so one weak video, a
  posting gap, hashtags, "algorithm hacks" and gear barely matter. Keep 1 to 2 hashtags (they cost nothing).
- Hits come in streaks: after a short does 5x the channel's normal, the next five were about twice as
  likely to hit. Make the next 5 videos the same kind of idea as a hit (rule in RUNBOOK step 1c).
- Judge an idea type after 20 to 30 videos, not 10. No hit by then (3x the median): change the idea type.
- Make it ours: our own characters, ideas and voice. Mass-produced look-alike output risks demonetization.

## Dropped: "In a world where..." (blocky, Dec 13)
- Tejas watched the test (videos/003-lie-shrink) and dropped it: "doesn't look right". Explainer on all
  3 channels. The blocky rig style and block sets stay in the engine but are not used.

## Human fingerprint (Dec 13; from a creator who says their channel was monetized in 7 days, Tejas pasted the transcript; that creator's claims)
- That creator says purely AI-sounding scripts are what get rejected or ignored. Every script is told by
  one consistent narrator persona, loaded from persona.md (how he talks, his opinions, words he never says).
- persona.md also lists 11 comedy patterns from viral animated shorts; use 2 to 3 per video.
- Every script has exactly one genuine human beat: a quick joke, an opinion or an aside, ideally a
  self-aware one ("which, honestly, is the most Boston thing I have ever heard"). One, not five.
- No generic filler: no "Let's dive in", "In today's video", "Have you ever wondered", "It's important to
  note", "In conclusion", "Fascinating, right?". Every line is a fact, a picture or the human beat.

## Length and voice
- 61 to 75 s (counts as a Short, qualifies for TikTok's 1-minute payouts). Reference shorts: 31-78 s, median ~60 s.
- Voice starts on frame 1. No intro, logo, outro or "follow for more". Video ends on the last word.
- One male narrator, fast and steady: 3.5 to 4.1 words/s, almost no pauses. About 230 to 270 words.

## Script: 6 beats (20 of 20 reference shorts follow it)
1. Hook: a paradox stated as fact, sentence 1, no setup, 10 to 16 words.
2. Setting: 1 to 2 lines, present tense, concrete numbers (date, heat, distance, a named person).
3. Escalation: 3 to 6 beats, stakes climb, 1 or 2 exaggeration jokes.
4. Mystery beat: "Wait, ...?"
5. "You see," pivot to the real mechanism, with an everyday analogy ("like jump-starting a dead battery").
6. Ironic payoff in the last 1 or 2 short sentences.
Plain spoken English, contractions, sentences around 13 words. Every fact checked against 2+ reliable sources.

## Picture (v3 look, Dec 13, matched to Tejas's screenshots of a top page in the format)
- Characters ("noodle" style, rig.STYLE): big round heads (about 40% of body height) with a soft radial
  shade and a thick dark-plum outline; small bean torso; thin limbs that bend in one smooth curve;
  dot hands; small rounded feet. Faces: dot eyes with a highlight, ^^ happy eyes, half-lidded smug
  eyes, thick angled brows, wide toothy grins, mustache blobs. Guard/captain caps with a star badge.
- Sets: soft wrap lighting (no hard toon bands), barely-there edge lines, ambient occlusion in creases,
  bloom on windows and lamps, muted slightly cool grade with lifted shadows (gl3d GRADE_*).
  Characters keep their outlines; the world does not.
- Motion: bouncy and continuous. Overshooting pose changes with squash and stretch, forearms trailing
  the upper arms (follow-through), breathing bounce and sway, head nods on the speaker's syllables.
- Light follows the story: noon, then sunset, then night-blue for the explanation.
- Every sentence illustrated literally; props carry the jokes.
- Camera holds about 80% of the time, moves in fast ease-out bursts, slow push-ins, close and low angles,
  occasional top-down prop inserts. Almost no hard cuts: whip pans, follow moves, short dissolves.
- Something changes on screen every 2 to 3 s.
- Captions: 1 to 2 words at a time, lowercase as spoken with punctuation kept, heavy rounded white
  font (Nunito Black, OFL) with a thick black outline and a soft shadow, centred at 63% of the height.

## Audio
- -14 LUFS, music bed 5 to 10 dB under the voice, short SFX on every hit (pop, honk, zap, ding).

## Packaging (matters most: title, cover frame and description together, per the 7-day creator)
- Search phrase: before writing, pick the 2 to 5 words a viewer would actually type to find this story
  ("why ice was shipped to india", "why pencils are yellow"). Write it in script.md as `Search phrase:`.
- Title = the search phrase + curiosity, then one emoji and 1 to 2 hashtags on YouTube. Example:
  "Why Boston shipped ice to India (it worked) 🧊 #history #shorts". Under 70 characters. Never clickbait
  the video doesn't pay off.
- Say the search phrase out loud in the first two sentences of the voiceover, and show it in the captions.
- Cover frame: the payoff image from shot 0, with the subject big and centred, no caption mid-word. Pick the
  timestamp in ms where it looks best and set it as the Buffer video asset's `metadata.thumbnailOffset`.
- Description (the post text on all 3): 2 to 3 plain sentences that use the search phrase and 2 or 3 related
  keywords naturally, then a question to drive comments. Hashtags: 1 to 2 on YouTube, 0 to 3 elsewhere.

## Topics that fit
- True, surprising events with a mechanism (weird history, "how it works", "what if").
- Each video needs its own real fact and angle, and new scenes and characters (YouTube's July 2026
  inauthentic-content rules target templated, look-alike mass production).

## Cadence and timing
- 1 video a day. Posting time and day barely matter (3,098-Shorts study), so post whenever the video is ready.
- Keep one format for 20 to 30 videos before judging it; follow hits with 5 of the same kind of idea.

## Sources
- 3,098-Shorts study: a YouTube video whose transcript Tejas pasted on Dec 13 (creator's own numbers, unverified)
- "Monetized in 7 days" creator: a second transcript Tejas pasted on Dec 13 (that creator's claims, unverified);
  source of the human fingerprint, packaging and MONETIZE.md rules
- https://postiz.com/blog/claude-animation-faceless-videos
- https://github.com/mromidev/claude-animated-shorts (references/STYLE_BIBLE.md, MIT)
- https://www.overseeros.com/blog/youtube-shorts-hooks-study
- https://virvid.ai/blog/viral-shorts-structures-faceless-2026
- https://danielrusnok.substack.com/p/how-a-faceless-channel-engineered
- https://buffer.com/resources/best-time-to-post-on-youtube/

## Build changes for 011 onward (Dec 15, research thread; evidence: research/virality-night-2026-12-14.md on the project side)
Why: viewers leave at 20-29 s on every platform; Slinky (moving object on frame 1) 1,212 views vs super glue (still
character) 4; kit videos 004-006 held the first shot 7.8-8.8 s; 0 comments or shares on 13 posts.
1. Frame 1 moving. First shot at most 2.5 s, 4+ visual changes in the first 10 s (cut, whip, push-in, insert).
   Push-ins and inserts under 1 s do not count toward the 12-cut cap.
2. Frame 0 = the payoff image, big, plus a static 3-6 word headline from 0 to 2.5 s at y 22-35 %. Cover frame there.
3. A second hook at 15-18 s: "But that's not the weird part" + the biggest escalation. Every shot has a character or a
   hand acting (inserts under 1 s excepted). Close or medium framing.
4. Captions: 1-3 big words, ~100 px at 1080 wide, white with a thick black stroke, the keyword in yellow, y 62-70 %,
   never over a face.
5. 40-45 s at 160-175 words, one question, the last line loops into the first, the last frame matches shot 0.
6. End on a spoken and on-screen either/or ("Genius or lucky?"), the same text as the caption.
7. Buffer gets the 1080 masters only.
Topic order (facts checked in the evidence file): Super Soaker, WD-40, why bubble gum is pink, Teflon (say "opened",
not "sawed"), saccharin (say "chemical on his hands", not "didn't wash"), Kleenex (skip the 60 % survey myth).
Velcro is done (008).
