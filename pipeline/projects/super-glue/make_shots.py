import json
def cam(fr, to, look, look2=None, fov=40, roll=0, rollTo=None, aperture=1.0, focus=None):
    c = {"move": "static", "from": fr, "to": to, "lookFrom": look, "lookTo": look2 or look, "fov": fov, "aperture": aperture}
    if roll or rollTo is not None: c["roll"] = roll; c["rollTo"] = roll if rollTo is None else rollTo
    if focus is not None: c["focus"] = focus
    return c
def act(id, x, z, acts, face=1, **k): return dict(id=id, x=x, z=z, face=face, acts=acts, **k)
L42 = {"year": 1942}; L51 = {"year": 1951}
HX, HZ = -0.15, -0.72   # Harry's spot in front of the bench
BOT = [0.02, 0.95, -1.43]
host_held = act("host", 0.0, -1.0, [{"do": "hang", "held": True, "lift": 0.32}])
harry_studio = act("harry", 1.4, -0.5, [{"do": "tada"}], face=-1)
shots = [
 # 1 HOOK: cold open on the payoff image, then the rejected bottle
 {"set": "studio", "setParams": {}, "ambience": "crowdLight",
  "camera": cam([0.35, 1.25, 3.4], [0.3, 1.3, 2.9], [0.25, 1.55, -1.0], fov=44),
  "actors": [host_held, harry_studio],
  "sfx": [{"name": "cheer", "at": 0.0, "gain": 0.35}],
  "cuts": [{"at": "@thrown", "set": "lab", "setParams": L42, "ambience": "room", "actors": [],
            "camera": cam([0.32, 1.42, -1.05], [0.25, 1.32, -1.15], [0.02, 1.0, -1.43], fov=38, roll=-10, rollTo=-6, aperture=0.6),
            "overlay": [{"type": "tag", "text": "TOO STICKY", "at": [0.02, 1.18, -1.43], "t0": "@too"}],
            "sfx": [{"name": "stamp", "at": "@too"}]}]},
 # 2 search phrase + name
 {"set": "lab", "setParams": L42, "ambience": "room",
  "camera": cam([1.2, 1.45, 2.6], [0.9, 1.4, 1.9], [-0.4, 1.25, -1.2], fov=42),
  "actors": [act("harry", HX, HZ, [{"do": "talk"}, {"do": "proud", "t0": "@Harry"}])],
  "overlay": [{"type": "tag", "text": "HARRY COOVER", "at": [HX, 2.25, HZ], "t0": "@Harry"}],
  "sfx": [{"name": "pop", "at": "@Harry"}]},
 # 3 setting: 1942, gun sights
 {"set": "lab", "setParams": L42, "ambience": "room",
  "camera": cam([-2.25, 2.05, -1.45], [-2.35, 2.1, -1.75], [-2.75, 2.15, -2.63], fov=40),
  "cuts": [{"at": "@Harry", "actors": [act("harry", HX, HZ, [{"do": "point"}])],
            "camera": cam([-1.6, 1.35, 1.0], [-1.4, 1.35, 0.6], [0.0, 1.2, -1.2], fov=40)},
           {"at": "@gun", "actors": [], "camera": {"move": "topDown", "target": [0.35, 0.95, -1.53], "dist": 0.75, "angle": 25, "amount": 25, "fov": 42, "aperture": 0.6},
            "overlay": [{"type": "tag", "text": "GUN SIGHT", "at": [0.35, 1.05, -1.53], "t0": 0.1}]}]},
 # 4 chemical will not stop sticking
 {"set": "lab", "setParams": L42, "ambience": "room",
  "camera": cam([0.9, 1.3, 1.1], [0.7, 1.3, 0.8], [-0.2, 1.25, -1.0], fov=40, roll=6, rollTo=8),
  "actors": [act("harry", HX, HZ, [{"do": "pour", "prop": "bottle"}, {"do": "worried", "t0": "@sticking"}])],
  "cuts": [{"at": "@sticking", "camera": cam([0.45, 1.6, 0.25], [0.35, 1.62, 0.05], [HX, 1.55, HZ], fov=38, roll=-8)}],
  "sfx": [{"name": "pour", "at": 0.2, "dur": 1.2}]},
 # 5 rule of three: glass, tools, Harry
 {"set": "lab", "setParams": L42, "ambience": "room",
  "camera": cam([-1.35, 1.3, -0.75], [-1.4, 1.25, -0.9], [-1.65, 1.02, -1.45], fov=38, roll=-9, aperture=0.6),
  "cuts": [{"at": "@tools", "camera": cam([-0.45, 1.35, -0.85], [-0.5, 1.3, -1.0], [-0.7, 1.08, -1.65], fov=38, roll=9, aperture=0.6)},
           {"at": "@Harry", "actors": [act("harry", HX, HZ, [{"do": "shock"}])],
            "camera": cam([0.3, 1.7, 0.4], [0.2, 1.68, 0.15], [HX, 1.6, HZ], fov=38), "sfx": [{"name": "boing", "at": 0.05}]}]},
 # 6 shelved for nine years
 {"set": "lab", "setParams": {"year": 1942, "shelved": True}, "ambience": "room",
  "camera": cam([-0.35, 1.72, -1.75], [-0.45, 1.7, -1.95], [-0.62, 1.68, -2.43], fov=38, aperture=0.6),
  "cuts": [{"at": "@nine", "camera": cam([-0.6, 1.9, -0.4], [-0.6, 1.85, -0.7], [-1.2, 1.8, -2.4], fov=42),
            "overlay": [{"type": "tag", "text": "9 YEARS", "at": [-0.62, 2.0, -2.42], "t0": 0.05}],
            "sfx": [{"name": "ding", "at": 0.05}]}]},
 # 7 1951, jet cockpits
 {"set": "lab", "setParams": L51, "ambience": "room",
  "camera": cam([1.6, 1.5, 2.4], [1.2, 1.45, 1.8], [-0.2, 1.25, -1.2], fov=42),
  "actors": [act("harry", -0.6, -0.7, [{"do": "talk"}]), act("fred", 0.55, -0.6, [{"do": "idle"}], face=-1)],
  "overlay": [{"type": "tag", "text": "1951", "at": [0.0, 2.35, -1.0], "t0": 0.15}],
  "cuts": [{"at": "@jet", "actors": [], "camera": cam([2.9, 1.95, -1.6], [3.0, 1.95, -1.75], [3.35, 1.95, -2.63], fov=40)}]},
 # 8 Fred spreads the chemical on the prisms
 {"set": "lab", "setParams": L51, "ambience": "room",
  "camera": cam([1.3, 1.55, 0.6], [1.1, 1.55, 0.3], [0.45, 1.3, -0.9], fov=40),
  "actors": [act("fred", 0.6, -0.78, [{"do": "paint", "prop": "bottle"}], face=-1), act("harry", -0.7, -0.62, [{"do": "watch"}])],
  "overlay": [{"type": "tag", "text": "FRED JOYNER", "at": [0.6, 2.2, -0.78], "t0": "@Fred"}],
  "cuts": [{"at": "@prisms", "actors": [], "camera": {"move": "topDown", "target": [0.39, 1.06, -1.63], "dist": 0.6, "angle": -20, "amount": 20, "fov": 42, "aperture": 0.6},
            "sfx": [{"name": "pour", "at": 0.1, "dur": 0.8}]}]},
 # 9 glued. Permanently.
 {"set": "lab", "setParams": {"year": 1951, "glued": True}, "ambience": "room",
  "camera": cam([0.6, 1.08, -1.25], [0.56, 1.08, -1.32], [0.39, 1.07, -1.63], fov=36, roll=12, rollTo=8, aperture=0.6),
  "sfx": [{"name": "stamp", "at": "@together"}],
  "cuts": [{"at": "@Permanently", "actors": [act("fred", 0.6, -0.78, [{"do": "shock"}], face=-1)],
            "camera": cam([1.05, 1.65, 0.0], [0.95, 1.64, -0.15], [0.6, 1.6, -0.78], fov=38, roll=-10)}]},
 # 10 one solid piece. Great job, Fred.
 {"set": "lab", "setParams": {"year": 1951, "glued": True}, "ambience": "room",
  "camera": cam([0.3, 1.5, 2.2], [0.2, 1.5, 1.9], [0.0, 1.25, -1.0], fov=40),
  "actors": [act("fred", 0.6, -0.78, [{"do": "facepalm"}], face=-1), act("harry", -0.55, -0.62, [{"do": "watch"}])],
  "cuts": [{"at": "@Great", "actors": [act("fred", 0.6, -0.78, [{"do": "worried"}], face=-1)],
            "camera": cam([0.85, 1.62, 0.05], [0.8, 1.62, -0.05], [0.6, 1.58, -0.78], fov=36), "sfx": [{"name": "softthud", "at": 0.05}]}]},
 # 11 the whole point (sunset)
 {"set": "lab", "setParams": {"year": 1951, "glued": True, "tint": "golden"}, "ambience": "room",
  "camera": cam([-1.4, 1.45, 1.0], [-1.25, 1.45, 0.6], [-0.3, 1.35, -0.8], fov=40),
  "actors": [act("harry", -0.3, -0.7, [{"do": "think"}, {"do": "tada", "t0": "@point"}])],
  "cuts": [{"at": "@realizes", "camera": cam([0.2, 1.62, 0.3], [0.1, 1.62, 0.05], [-0.3, 1.58, -0.7], fov=38)}],
  "sfx": [{"name": "ding", "at": "@point"}]},
 # 12 Wait, how?
 {"set": "lab", "setParams": {"year": 1951, "glued": True, "tint": "golden"}, "ambience": "room",
  "camera": cam([0.25, 1.65, 0.05], [0.15, 1.65, -0.15], [-0.3, 1.6, -0.7], fov=36, roll=-6),
  "actors": [act("harry", -0.3, -0.7, [{"do": "think"}])],
  "cuts": [{"at": "@heat", "actors": [], "camera": cam([-0.35, 1.32, -1.05], [-0.4, 1.3, -1.15], [-0.48, 1.12, -1.5], fov=36, aperture=0.6)},
           {"at": "@clamps", "actors": [], "camera": cam([-0.05, 1.4, -1.15], [-0.1, 1.38, -1.25], [-0.27, 1.28, -1.75], fov=36, roll=8, aperture=0.6)}]},
 # 13 You see: film of water (night blue)
 {"set": "molecules", "setParams": {}, "ambience": "room",
  "camera": cam([0.0, 2.2, 4.4], [0.0, 1.9, 3.8], [0.0, 0.2, 0.0], fov=42),
  "overlay": [{"type": "tag", "text": "WATER", "at": [1.2, 0.25, 0.8], "t0": "@water"}],
  "cuts": [{"at": "@film", "camera": cam([-1.2, 0.5, 1.6], [-0.9, 0.45, 1.3], [-0.6, 0.08, 0.2], fov=40, roll=-6)}]},
 # 14 molecules link into chains
 {"set": "molecules", "setParams": {"linkAt": "@link"}, "ambience": "room",
  "camera": cam([0.0, 2.6, 4.2], [0.0, 2.3, 3.6], [0.0, 0.4, 0.0], fov=44),
  "overlay": [{"type": "tag", "text": "GLUE", "at": [-1.6, 1.4, 0.0], "t0": 0.1}],
  "sfx": [{"name": "pop", "at": "@link"}, {"name": "pop", "at": "@chains", "gain": 0.3}],
  "cuts": [{"at": "@chains", "camera": cam([-3.2, 0.7, 1.4], [-2.6, 0.6, 1.2], [0.0, 0.22, 0.0], fov=40, roll=-5, rollTo=-2)}]},
 # 15 conga analogy
 {"set": "lab", "setParams": {"year": 1951, "tint": "golden"}, "ambience": "room",
  "camera": cam([0.4, 1.4, 2.2], [0.3, 1.4, 1.9], [-0.4, 1.15, -0.4], fov=40),
  "actors": [act("p1", -1.8, -0.3, [{"do": "conga", "x1": -0.6}])],
  "cuts": [{"at": "@ten", "camera": cam([0.6, 1.6, 3.6], [0.4, 1.6, 3.2], [-0.3, 1.1, -0.4], fov=44),
            "actors": [act("p1", 0.6, -0.3, [{"do": "conga", "x1": 1.6}]), act("harry", 0.0, -0.3, [{"do": "conga", "x1": 1.0}]),
                       act("p2", -0.6, -0.3, [{"do": "conga", "x1": 0.4}]), act("fred", -1.2, -0.3, [{"do": "conga", "x1": -0.2}]),
                       act("p3", -1.8, -0.3, [{"do": "conga", "x1": -0.8}])],
            "sfx": [{"name": "cheer", "at": 0.1, "gain": 0.3}]}]},
 # 16 1958 on sale, 1959 TV show
 {"set": "lab", "setParams": {"year": 1951, "product": True}, "ambience": "room",
  "camera": cam([0.35, 1.45, -0.95], [0.3, 1.38, -1.05], [0.02, 1.05, -1.5], fov=38, roll=-6, aperture=0.6),
  "overlay": [{"type": "tag", "text": "1958", "at": [0.02, 1.35, -1.5], "t0": 0.15}],
  "sfx": [{"name": "cash", "at": "@sale"}],
  "cuts": [{"at": "@1959", "set": "studio", "setParams": {}, "ambience": "crowdLight",
            "camera": cam([1.5, 1.7, 3.9], [1.0, 1.6, 3.3], [0.0, 1.4, -1.0], fov=44),
            "actors": [act("host", -0.55, -0.6, [{"do": "talk"}]), act("harry", 2.1, -0.5, [{"do": "walk", "x1": 1.4, "t1": 1.2}, {"do": "proud", "t0": 1.2}], face=-1)],
            "sfx": [{"name": "cheer", "at": 0.1, "gain": 0.35}]}]},
 # 17 one drop lifts the host
 {"set": "studio", "setParams": {}, "ambience": "crowdLight",
  "camera": cam([0.45, 2.35, -0.35], [0.4, 2.4, -0.45], [0.0, 2.6, -1.0], fov=36, roll=8, rollTo=4, aperture=0.6),
  "cuts": [{"at": "@lifts", "camera": cam([0.6, 0.55, 2.6], [0.5, 0.6, 2.2], [0.0, 1.35, -1.0], fov=44),
            "actors": [act("host", 0.0, -1.0, [{"do": "hang", "lift": 0.32}]), act("harry", 1.4, -0.5, [{"do": "proud"}], face=-1)],
            "sfx": [{"name": "boing", "at": 0.1}, {"name": "cheer", "at": 0.35, "gain": 0.4}]}]},
 # 18 Yes, I checked. One drop.
 {"set": "studio", "setParams": {}, "ambience": "crowdLight",
  "camera": cam([0.15, 0.35, 1.2], [0.12, 0.38, 1.0], [0.0, 0.7, -1.0], fov=42),
  "actors": [host_held],
  "cuts": [{"at": "@One", "actors": [], "camera": cam([0.3, 2.6, -0.55], [0.28, 2.6, -0.6], [0.0, 2.61, -1.0], fov=34, aperture=0.6),
            "sfx": [{"name": "ding", "at": 0.05}]}]},
 # 19 callback
 {"set": "studio", "setParams": {}, "ambience": "crowdLight",
  "camera": cam([0.4, 1.4, 2.0], [0.6, 1.6, 4.4], [0.2, 1.5, -1.0], fov=44),
  "actors": [host_held, act("harry", 1.4, -0.5, [{"do": "proud"}], face=-1)],
  "cuts": [{"at": "@famous", "camera": cam([1.25, 1.62, 0.6], [1.2, 1.62, 0.45], [0.95, 1.58, -0.55], fov=38),
            "actors": [harry_studio]}]},
]

def close(tx, tz, ty=1.36, dx=0.45, dist=2.3, fov=36, roll=0):
    return cam([tx + dx, ty + 0.08, tz + dist], [tx + dx * 0.9, ty + 0.07, tz + dist - 0.2], [tx, ty, tz], fov=fov, roll=roll)
shots[3]["cuts"][0]["camera"] = close(HX, HZ, roll=-6)
shots[4]["cuts"][1]["camera"] = close(HX, HZ)
shots[8]["cuts"][0]["camera"] = close(0.6, -0.78, dx=0.4, roll=-8)
shots[9]["cuts"][0]["camera"] = close(0.6, -0.78, dx=0.25)
shots[10]["cuts"][0]["camera"] = close(-0.3, -0.7, dx=0.4)
shots[11]["camera"] = close(-0.3, -0.7, dx=0.4, roll=-5)
shots[18]["cuts"][0]["camera"] = close(1.4, -0.5, dx=-0.3)
shots[6]["cuts"][0]["camera"] = cam([-2.3, 1.95, 0.95], [-2.45, 1.95, 0.92], [-3.28, 1.95, 0.9], fov=40)
shots[7]["cuts"][0]["camera"]["dist"] = 0.95
shots[8]["camera"] = cam([0.85, 1.32, -0.85], [0.8, 1.3, -0.95], [0.37, 1.06, -1.63], fov=36, roll=10, rollTo=7, aperture=0.6)
shots[2]["cuts"][1]["camera"]["dist"] = 0.95
shots[0]["cuts"][0]["camera"] = cam([0.45, 1.5, -0.8], [0.38, 1.42, -0.9], [0.02, 1.02, -1.43], fov=38, roll=-10, rollTo=-6, aperture=0.6)

# conga: track the first dancer, then a wide line of five, all moving within the shot
shots[14]["actors"] = [act("p1", -1.4, -0.3, [{"do": "conga", "x1": 0.4, "t1": 3.2}])]
shots[14]["camera"] = cam([-0.95, 1.45, 2.9], [0.25, 1.45, 2.9], [-1.05, 1.05, -0.3], [0.25, 1.05, -0.3], fov=40)
shots[14]["cuts"][0]["actors"] = [act(n, x, -0.3, [{"do": "conga", "x1": x + 0.7, "t1": 2.6}]) for n, x in [("p1", 0.9), ("harry", 0.3), ("p2", -0.3), ("fred", -0.9), ("p3", -1.5)]]
shots[14]["cuts"][0]["camera"] = cam([-0.05, 1.55, 4.9], [0.15, 1.55, 4.6], [-0.05, 1.0, -0.3], [0.15, 1.0, -0.3], fov=44)

# 9:16 frames are narrow and bean heads are ~0.7 m wide: keep character cameras >= 3.5 m from their look point
import math
def back_off(c, mind=3.5):
    if c.get("move") != "static": return
    for pk, lk in (("from", "lookFrom"), ("to", "lookTo")):
        p, l = c[pk], c[lk]
        d = [p[i] - l[i] for i in range(3)]; n = math.sqrt(sum(x * x for x in d))
        if n < mind: c[pk] = [round(l[i] + d[i] * mind / n, 3) for i in range(3)]
for sh in shots:
    if sh.get("actors"): back_off(sh["camera"])
    cur = sh.get("actors", [])
    for c in sh.get("cuts", []):
        acts = c.get("actors", cur)
        if acts and "camera" in c: back_off(c["camera"])

spec = {
 "meta": {"voice": "en-us-ryan-high", "wordsPerSecond": 4.0, "targetSeconds": [61, 75], "charStyle": "bean",
          "look": {"ao": 0.9, "bloom": 0.55, "inkColor": "#2a1530", "hardShadows": True, "dof": 0.42, "saturation": 1.12},
          "captionY": 0.63, "captionStyle": "nunito", "captionColor": "#ffffff", "emphasisColor": "#ffd23f",
          "sentenceMin": 1.5, "sentenceMax": 7.5, "leadIn": 0.04, "tail": 0.1, "noPad": True,
          "searchPhrase": "how super glue was invented"},
 "characters": {
  "harry": {"height": 1.76, "shirt": "#f4f4ef", "pants": "#3d405b", "shoes": "#2b2d42", "hair": "#2b2118", "hairStyle": "slick", "glasses": True, "tie": "#1d3557"},
  "fred": {"height": 1.72, "shirt": "#f4f4ef", "pants": "#5c4033", "shoes": "#3b2a1a", "hair": "#b5651d", "hairStyle": "curls", "bowtie": "#2a9d8f"},
  "host": {"height": 1.78, "shirt": "#264653", "pants": "#1b263b", "shoes": "#111111", "hair": "#3b2a1a", "hairStyle": "slick", "bowtie": "#c1121f", "mustache": True},
  "p1": {"height": 1.62, "shirt": "#f28482", "dress": True, "shoes": "#3d405b", "hair": "#f2c14e", "hairStyle": "curls"},
  "p2": {"height": 1.7, "shirt": "#90be6d", "pants": "#264653", "shoes": "#fff", "hair": "#4a2c17", "hairStyle": "short"},
  "p3": {"height": 1.66, "shirt": "#ffd166", "pants": "#6d597a", "shoes": "#222", "hair": "#8d99ae", "hairStyle": "bald", "glasses": True}},
 "shots": shots,
}
emph = [["super", "glue", "sticky"], ["super", "glue"], ["1942", "gun"], ["sticking"], ["glass", "tools", "Harry"], ["nine"], ["1951", "jet"],
        ["prisms"], ["Permanently"], ["solid", "Fred"], ["point"], ["Wait"], ["water"], ["chains"], ["conga"], ["1958", "1959"], ["single", "drop"], ["One"], ["famous", "sticky"]]
for s, e in zip(shots, emph): s["emphasis"] = e
for i, h in {2: 0.35, 4: 0.5, 5: 0.35, 8: 0.3, 17: 0.3}.items(): shots[i]["hold"] = h
import os
json.dump(spec, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots.json"), "w"), indent=1)
print(len(shots), sum(1 + len(s.get("cuts", [])) for s in shots))
