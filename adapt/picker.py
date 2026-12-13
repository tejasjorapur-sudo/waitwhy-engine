"""Pick the next video's topic from candidates the session researched.

  python -m adapt.picker /tmp/candidates.json          # prints the pick and a "Why this topic" block for script.md

candidates.json is a list written by the session after its trend searches (RUNBOOK step 1d):
  [{"title": "Why pencils are yellow", "idea_type": "everyday-object", "format": "explainer",
    "search_phrase": "why are pencils yellow", "trend": 0.6, "trend_note": "back-to-school searches up; #history trending on Shorts",
    "hook": "The most popular pencil in America is yellow because of a Chinese emperor."}, ...]
trend: 0 to 1, how strongly this week's searches/news support it (0 if none).

Score = 3.0 if the idea type follows a recent hit (streak rule)
      + 2.0 x trend
      + 1.5 because the story is new
      + 0.5 if the idea type is one of the channel's formats (IDEA_TYPES)
      - 1.0 if the candidate has no search_phrase (packaging matters most; FORMULA.md)
      - 2.5 if the idea type has gone 25+ videos without a hit (switch rule)
Candidates whose title words mostly (60%+) appear in a done video's script.md are dropped as repeats.
"""
import glob, json, os, re, sys, datetime as dt
from adapt import analytics as AN

ROOT = AN.ROOT
# Explainer on all 3 channels (Tejas, Dec 13). "world-rule" (blocky "In a world where") was tested and dropped.
IDEA_TYPES = {
    "everyday-object": "the hidden story behind something you use every day",
    "underdog-trick": "a real underdog who beat the experts with one hidden trick",
}
PICKS = os.path.join(AN.AD, "picks.jsonl")
DECISIONS = os.path.join(AN.AD, "decisions.md")
STOP = set("the a an of to in on and or is was why how what who it its for with that this were are by from at as be".split())


def _words(s):
    return {w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP and len(w) > 2}


def done_stories():
    out = []
    for p in sorted(glob.glob(os.path.join(ROOT, "videos", "*", "script.md"))):
        out.append((os.path.basename(os.path.dirname(p)), _words(open(p).read())))
    return out


def overlap(title_words, done_words):
    """share of the candidate's title words that already appear in a done video's script.md"""
    return len(title_words & done_words) / max(1, len(title_words))


def type_streaks(summary):
    """videos since the last hit, per idea type."""
    reg = {r["slug"]: r.get("idea_type") for r in AN._jl(AN.POSTS)}
    hits = set(summary.get("hits", []))
    since = {}
    for slug in summary.get("videos", []):
        t = reg.get(slug)
        since[t] = 0 if slug in hits else since.get(t, 0) + 1
    return since


def pick(cands):
    sm = AN.summary(write=False)
    follow_type = sm.get("follow_idea_type")
    since = type_streaks(sm)
    done = done_stories()
    scored = []
    for c in cands:
        w = _words(c.get("title", ""))
        ov = max([overlap(w, d) for _, d in done] or [0.0])
        if ov >= 0.6:
            continue
        t = c.get("idea_type")
        s, why = 0.0, []
        if follow_type and t == follow_type:
            s += 3.0; why.append(f"follows the recent hit {sm['follow_hit']} (same idea type)")
        tr = float(c.get("trend", 0) or 0)
        s += 2.0 * tr
        if tr > 0:
            why.append(f"trend {tr:.1f}: {c.get('trend_note', '')}".strip())
        s += 1.5; why.append("new story (not done before)")
        if t in IDEA_TYPES:
            s += 0.5
        sp = (c.get("search_phrase") or "").strip()
        if sp:
            why.append(f"search phrase: {sp}")
        else:
            s -= 1.0; why.append("penalty: no search phrase")
        if since.get(t, 0) >= 25:
            s -= 2.5; why.append(f"penalty: {since[t]} videos of this idea type without a hit")
        scored.append((round(s, 2), c, why))
    scored.sort(key=lambda x: -x[0])
    return sm, scored


def main(a):
    if not a:
        print(__doc__); return
    cands = json.load(open(a[0]))
    sm, scored = pick(cands)
    if not scored:
        print("No usable candidate: all repeat a done story. Research new ones."); return
    s, c, why = scored[0]
    rec = dict(at=dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), pick=c, score=s, why=why,
               runners_up=[(x[0], x[1].get("title")) for x in scored[1:4]], advice=sm.get("advice", []))
    AN._append(PICKS, [rec])
    stale = [t for t, n in type_streaks(sm).items() if t and n >= 25]
    if stale:
        os.makedirs(AN.AD, exist_ok=True)
        with open(DECISIONS, "a") as f:
            f.write(f"- {rec['at']}: idea type(s) {', '.join(stale)} reached 25+ videos without a hit; "
                    f"picked {c.get('idea_type')} instead.\n")
    print(json.dumps(rec, indent=2))
    print("\n## Why this topic\n" + "\n".join(f"- {w}" for w in why)
          + f"\n- score {s}; runners-up: " + "; ".join(f"{t} ({sc})" for sc, t in rec["runners_up"])
          + ("\n- " + "\n- ".join(sm.get("advice", [])) if sm.get("advice") else ""))


if __name__ == "__main__":
    main(sys.argv[1:])
