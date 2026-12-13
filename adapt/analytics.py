"""View tracking for the daily run.

The session (which has the Buffer tools) saves raw Buffer answers to JSON files; this module does the
bookkeeping so every run, in any fresh container, reaches the same decisions from the repo alone.

  python -m adapt.analytics register NNN-slug youtube <postId> [tiktok <postId> ...]   # after drafts are made
  python -m adapt.analytics ingest /tmp/posts_page1.json [/tmp/posts_page2.json ...]  # list_posts includeMetrics answers
  python -m adapt.analytics summary                                                    # medians, hits, streak advice

Files (committed to git):
  analytics/posts.jsonl     one line per Buffer post we created: slug, platform, post_id, idea_type, format
  analytics/log.jsonl       one line per metrics snapshot: date, slug, platform, post_id, views, likes, comments, shares
  analytics/summary.json    latest per-video numbers, per-platform median of the last 20, hits (>= 3x median)
"""
import json, os, re, statistics, sys, datetime as dt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AD = os.path.join(ROOT, "analytics")
POSTS = os.path.join(AD, "posts.jsonl")
LOG = os.path.join(AD, "log.jsonl")
SUMMARY = os.path.join(AD, "summary.json")
HIT_X = 3.0          # a hit is at least 3x the channel's median of its last 20 videos
WINDOW = 20

METRIC_ALIASES = {
    "views": ("views", "view", "videoviews", "video_views", "plays", "play", "impressions", "impression", "reach"),
    "likes": ("likes", "like", "reactions", "reaction", "favorites", "hearts"),
    "comments": ("comments", "comment", "replies"),
    "shares": ("shares", "share", "reposts", "retweets", "saves"),
}
PREFER = ("views", "videoviews", "video_views", "plays", "impressions", "reach")   # first found wins for views


def _jl(path):
    if not os.path.exists(path):
        return []
    with open(path) as f:
        return [json.loads(l) for l in f if l.strip()]


def _append(path, rows):
    os.makedirs(AD, exist_ok=True)
    with open(path, "a") as f:
        for r in rows:
            f.write(json.dumps(r, sort_keys=True) + "\n")


def _norm(k):
    return re.sub(r"[^a-z_]", "", str(k).lower())


def extract_metrics(post):
    """Buffer's metric shape varies by network. Accepts a dict, or a list of {type|name|key, value|count}."""
    raw = {}

    def take(name, val):
        try:
            v = float(val)
        except (TypeError, ValueError):
            return
        raw.setdefault(_norm(name), v)

    def walk(o):
        if isinstance(o, dict):
            name = o.get("type") or o.get("name") or o.get("key") or o.get("metric")
            val = o.get("value", o.get("count", o.get("total")))
            if name is not None and val is not None and not isinstance(val, (dict, list)):
                take(name, val)
            for k, v in o.items():
                if isinstance(v, (int, float)) and not isinstance(v, bool):
                    take(k, v)
                elif isinstance(v, (dict, list)):
                    walk(v)
        elif isinstance(o, list):
            for x in o:
                walk(x)
    for key in ("metrics", "statistics", "analytics", "insights"):
        if key in post:
            walk(post[key])
    out = {}
    for field, names in METRIC_ALIASES.items():
        order = PREFER if field == "views" else names
        for n in order:
            if n in raw:
                out[field] = raw[n]; break
    return out


def _posts_from(obj):
    """accepts a list_posts answer ({edges:[{node}]}), a list of posts, or one post."""
    if isinstance(obj, dict) and "edges" in obj:
        return [e.get("node", e) for e in obj["edges"]]
    if isinstance(obj, dict) and "post" in obj:
        return [obj["post"]]
    if isinstance(obj, list):
        return obj
    return [obj]


def register(slug, pairs, idea_type=None, fmt=None):
    rows = []
    for platform, pid in zip(pairs[::2], pairs[1::2]):
        rows.append(dict(slug=slug, platform=platform.lower(), post_id=pid, idea_type=idea_type, format=fmt,
                         registered=dt.date.today().isoformat()))
    _append(POSTS, rows)
    return rows


def ingest(paths):
    known = {r["post_id"]: r for r in _jl(POSTS)}
    today = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    rows, unknown = [], 0
    for p in paths:
        with open(p) as f:
            data, _ = json.JSONDecoder().raw_decode(f.read().lstrip())   # Buffer appends a rateLimit object; ignore it
        for post in _posts_from(data):
            pid = post.get("id")
            reg = known.get(pid)
            if not reg:
                unknown += 1
                continue
            m = extract_metrics(post)
            if not m:
                continue
            rows.append(dict(at=today, slug=reg["slug"], platform=reg["platform"], post_id=pid,
                             sent_at=post.get("sentAt") or post.get("dueAt"), **m))
    _append(LOG, rows)
    return rows, unknown


def summary(write=True):
    reg = _jl(POSTS)
    latest = {}
    for r in _jl(LOG):
        latest[(r["slug"], r["platform"])] = r          # log is append-only, later lines are newer
    types = {r["slug"]: r.get("idea_type") for r in reg}
    fmts = {r["slug"]: r.get("format") for r in reg}
    order = []
    for r in reg:
        if r["slug"] not in order:
            order.append(r["slug"])
    per_platform = {}
    for (slug, plat), r in latest.items():
        per_platform.setdefault(plat, []).append((order.index(slug) if slug in order else 0, slug, r.get("views", 0.0)))
    plat_out = {}
    hits = set()
    for plat, rows in per_platform.items():
        rows.sort()
        last = rows[-WINDOW:]
        med = statistics.median([v for _, _, v in last]) if last else 0.0
        ph = [s for _, s, v in last if med > 0 and v >= HIT_X * med and len(last) >= 5]
        hits.update(ph)
        plat_out[plat] = dict(videos=len(rows), median_last20=med, hits=ph)
    # streak advice: newest hit among the last 5 videos, and videos since the last hit per idea type
    recent = order[-5:]
    follow = next((s for s in reversed(recent) if s in hits), None)
    since_hit = 0
    for s in reversed(order):
        if s in hits:
            break
        since_hit += 1
    advice = []
    if follow:
        advice.append(f"Recent hit {follow} (idea type: {types.get(follow)}, format: {fmts.get(follow)}). "
                      f"Make this video the same idea type with a new story.")
    if since_hit >= 25 and len(order) >= 20:
        advice.append(f"{since_hit} videos without a hit: change the idea type (log it in analytics/decisions.md).")
    if len(order) < 5:
        advice.append("Fewer than 5 tracked videos: no streak signal yet; pick on trends and novelty.")
    out = dict(updated=dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), videos=order, platforms=plat_out,
               hits=sorted(hits), follow_hit=follow, follow_idea_type=types.get(follow) if follow else None,
               videos_since_hit=since_hit, advice=advice)
    if write:
        os.makedirs(AD, exist_ok=True)
        with open(SUMMARY, "w") as f:
            json.dump(out, f, indent=2)
    return out


def main(a):
    if not a:
        print(__doc__); return
    cmd = a.pop(0)
    if cmd == "register":
        slug = a.pop(0)
        kw = {}
        for opt in ("--idea-type", "--format"):
            if opt in a:
                i = a.index(opt); kw[opt[2:].replace("-", "_")] = a[i + 1]; del a[i:i + 2]
        print(register(slug, a, kw.get("idea_type"), kw.get("format")))
    elif cmd == "ingest":
        rows, unk = ingest(a)
        print(f"logged {len(rows)} metric rows; {unk} posts not ours (not in analytics/posts.jsonl)")
        print(json.dumps(summary(), indent=2))
    elif cmd == "summary":
        print(json.dumps(summary(), indent=2))


if __name__ == "__main__":
    main(sys.argv[1:])
