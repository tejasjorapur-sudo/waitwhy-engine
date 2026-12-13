"""Video 001: The 1904 Olympic marathon. Run:  python story.py [--preview]
Facts and sources: see script.md in this folder."""
import math, os, sys, json, argparse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.dirname(HERE)))  # explainer/

from engine import core
from engine.core import (Person, car_1904, dog, apple_tree, bottle, sign, battery, bolt, puff, speech, sweat, zzz,
                         stink, speed_lines, confetti, ground, stadium, finish_tape, shadow, circle, ellipse, poly,
                         line, stroke, text, rrect_pts, ease_out, ease_in_out, lerp, View, Xf, star)
from engine.render import Shot, Timeline, tts_sentences, render_video, FONT

SENTENCES = [
    {"say": "The winner of the 1904 Olympic marathon was running on rat poison.",
     "tts": "The winner of the nineteen-oh-four Olympic marathon was running on rat poison.", "hi": ["1904", "rat", "poison"]},
    {"say": "And he wasn't even the first guy across the line.", "hi": ["first"]},
    {"say": "It's August in St. Louis, it's ninety degrees, and thirty-two runners are lining up for twenty-five miles of dusty hills.",
     "caption": "It's August in St. Louis, it's 90 degrees, and 32 runners are lining up for 25 miles of dusty hills.",
     "hi": ["90", "32", "25"]},
    {"say": "The organizer gives them exactly one water stop, and that's on purpose, to study what thirst does to athletes.",
     "hi": ["one", "purpose,"]},
    {"say": "Nine miles in, Fred Lorz gets a cramp, so he does what any serious athlete would do.",
     "caption": "9 miles in, Fred Lorz gets a cramp, so he does what any serious athlete would do.", "hi": ["cramp,"]},
    {"say": "He climbs into a car.", "hi": ["car"]},
    {"say": "Behind him, a Cuban runner named Andarín Carvajal gets hungry, eats some apples off a tree, and they're rotten.",
     "tts": "Behind him, a Cuban runner named Andareen Carvahal gets hungry, eats some apples off a tree, and they're rotten.",
     "hi": ["rotten"]},
    {"say": "So he lies down and takes a nap.", "hi": ["nap"]},
    {"say": "Another runner, Len Taunyane, gets chased a mile off course by a dog.",
     "tts": "Another runner, Len Tawn-yah-nay, gets chased a mile off course by a dog.", "hi": ["dog"]},
    {"say": "Then the car breaks down, so Lorz hops out, jogs into the stadium, and crosses the line first.",
     "hi": ["breaks", "first"]},
    {"say": "Everyone's cheering, right up until somebody mentions the car.", "hi": ["car"]},
    {"say": "Meanwhile, Thomas Hicks can barely stand, so his trainers feed him strychnine mixed with raw egg whites.",
     "hi": ["strychnine", "egg"]},
    {"say": "Then a second dose, washed down with brandy.", "hi": ["brandy"]},
    {"say": "Hicks gets carried across the line and wins, with the slowest winning time in Olympic history.",
     "hi": ["carried", "slowest"]},
    {"say": "Wait, his own team poisoned him?", "hi": ["poisoned"]},
    {"say": "You see, back then, a tiny dose of strychnine was a legal pick-me-up.", "hi": ["legal"]},
    {"say": "It jolts your nerves, like jump-starting a dead car battery.", "hi": ["jolts"]},
    {"say": "Only fourteen of the thirty-two runners finished at all.",
     "caption": "Only 14 of the 32 runners finished at all.", "hi": ["14"]},
    {"say": "And the guy who stopped for a nap? He came fourth.", "hi": ["nap?", "fourth"]},
]

F = FONT
HZ = 1500           # horizon (world y)
GY = 2050           # runners' feet on the road
S = 40              # base character scale

# cast (colors are invented for the cartoon)
HICKS = Person(skin=0, shirt=(245, 245, 240, 255), shorts=(40, 50, 90, 255), hair=(80, 55, 35, 255), mustache=True, fontpath=F)
LORZ = Person(skin=0, shirt=(60, 110, 210, 255), shorts=(245, 245, 240, 255), hair=(40, 30, 25, 255), fontpath=F)
CARV = Person(skin=1, shirt=(250, 250, 240, 255), shorts=(70, 70, 80, 255), hair=(30, 25, 20, 255), hat="cap",
              hat_color=(200, 60, 50, 255), long_pants=True, fontpath=F)
LEN = Person(skin=3, shirt=(70, 160, 90, 255), shorts=(245, 245, 240, 255), hair=(20, 15, 15, 255), fontpath=F)
BOSS = Person(skin=0, jacket=(45, 45, 60, 255), shorts=(45, 45, 60, 255), long_pants=True, hat="top",
              hat_color=(30, 30, 35, 255), mustache=True, hair=(120, 110, 100, 255), fontpath=F)
TR1 = Person(skin=0, jacket=(110, 70, 50, 255), shorts=(110, 70, 50, 255), long_pants=True, hat="bowler",
             hat_color=(50, 40, 35, 255), mustache=True, hair=(60, 40, 30, 255), fontpath=F)
TR2 = Person(skin=1, jacket=(60, 80, 70, 255), shorts=(60, 80, 70, 255), long_pants=True, hat="bowler",
             hat_color=(40, 40, 40, 255), hair=(30, 25, 20, 255), fontpath=F)
FAN = Person(skin=2, jacket=(140, 60, 60, 255), shorts=(80, 60, 50, 255), long_pants=True, hat="bowler",
             hat_color=(230, 205, 140, 255), hair=(30, 25, 20, 255), fontpath=F)
CROWD = [Person(skin=k % 4, shirt=c, shorts=(245, 245, 240, 255), hair=h, mustache=(k % 3 == 0), number=n, fontpath=F)
         for k, (c, h, n) in enumerate([((230, 80, 70, 255), (60, 40, 30, 255), 7), ((240, 200, 60, 255), (30, 25, 20, 255), 12),
                                        ((140, 90, 200, 255), (110, 70, 40, 255), 23), ((60, 170, 200, 255), (40, 30, 25, 255), 31),
                                        ((250, 140, 60, 255), (20, 20, 20, 255), 4), ((90, 200, 120, 255), (90, 60, 40, 255), 18)])]


def spring(t, t0, dur=0.35):
    """0 before t0, overshooting pop to 1 after."""
    if t < t0:
        return 0.0
    x = (t - t0) / dur
    if x >= 1:
        return 1.0
    return 1 + 0.25 * math.sin(x * math.pi * 1.5) * (1 - x) - (1 - ease_out(x))


def scrolled(v, dx):
    return View(v.cx + dx, v.cy, v.z, v.dx, raw=True)


# ---------------------------------------------------------------- props local to this video
def thermometer(d, v, x, y, s, level):
    X = Xf(x, y, s)
    poly(d, v, [X(*q) for q in rrect_pts(-0.8, -9, 0.8, 0, 0.8)], (250, 250, 250, 255), 1.0)
    circle(d, v, *X(0, 0.4), 1.4 * s, (225, 40, 40, 255), 1.0)
    top = -0.5 - 8.0 * level
    poly(d, v, [X(*q) for q in [(-0.42, top), (0.42, top), (0.42, 0), (-0.42, 0)]], (225, 40, 40, 255), 0.0, outline=False)
    for k in range(1, 8):
        line(d, v, [X(0.8, -k * 1.1), X(0.2, -k * 1.1)], 0.6)


def water_barrel(d, v, x, y, s):
    X = Xf(x, y, s)
    poly(d, v, [X(*q) for q in rrect_pts(-2, -4.5, 2, 0, 0.6)], (150, 100, 60, 255), 1.0)
    for hy in (-3.6, -0.9):
        line(d, v, [X(-2, hy), X(2, hy)], 1.0)
    ellipse(d, v, *X(0, -4.5), 2 * s, 0.5 * s, (90, 160, 230, 255), 0.8)


def clipboard(d, v, xy):
    x, y = xy
    poly(d, v, rrect_pts(x - 30, y - 90, x + 50, y + 10, 6, 2), (180, 130, 80, 255), 0.7)
    poly(d, v, [(x - 20, y - 78), (x + 40, y - 78), (x + 40, y), (x - 20, y)], (250, 250, 245, 255), 0.5)
    for k in range(4):
        line(d, v, [(x - 12, y - 64 + k * 16), (x + 30, y - 64 + k * 16)], 0.4)


def apple_in_hand(color):
    def f(d, v, xy):
        circle(d, v, xy[0], xy[1] - 10, 22, color, 0.7)
        line(d, v, [(xy[0], xy[1] - 32), (xy[0] + 4, xy[1] - 44)], 0.6)
    return f


def bottle_in_hand(label="", skull=False, color=(90, 160, 90, 255)):
    def f(d, v, xy):
        bottle(d, v, xy[0], xy[1] + 40, 26, color, label, F, skull)
    return f


def egg_in_hand(d, v, xy):
    x, y = xy
    ellipse(d, v, x, y - 22, 24, 30, (250, 248, 238, 255), 0.7)


def stamp(d, v, x, y, s, msg, k):
    if k <= 0:
        return
    sc = s * (1 + 0.6 * (1 - min(1, k)))
    f = core.font(F, v.s(sc))
    sx, sy = v.p(x, y)
    bb = d.textbbox((sx, sy), msg, font=f, anchor="mm")
    pad = v.s(sc * 0.35)
    a = int(255 * min(1, k))
    d.rounded_rectangle([bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad], radius=v.s(10), outline=(210, 30, 40, a),
                        width=v.lw(2.2), fill=(255, 245, 235, int(a * 0.85)))
    d.text((sx, sy), msg, font=f, fill=(210, 30, 40, a), anchor="mm")


def big_clock(d, v, x, y, s, msg):
    poly(d, v, rrect_pts(x - 7 * s, y - 2.4 * s, x + 7 * s, y + 2.4 * s, 0.6 * s), (30, 30, 40, 255), 1.2)
    text(d, v, x, y, msg, 2.6 * s, (255, 210, 60, 255), F)


def question_marks(d, v, x, y, s, t):
    for k in range(3):
        a = t * 2 + k * 2.1
        px, py = x + math.cos(a) * s * 3.2, y + math.sin(a) * s * 1.2 - s * 0.5
        text(d, v, px, py, "?", s * 1.7, (255, 220, 60, 255), F, stroke_w=s * 0.12)


def podium(d, v, x, y, s, label, color):
    poly(d, v, rrect_pts(x - 3 * s, y - 2.4 * s, x + 3 * s, y, 0.2 * s), color, 1.0)
    text(d, v, x, y - 1.2 * s, label, 1.5 * s, (255, 255, 255, 255), F, stroke_w=0.1 * s)


# ---------------------------------------------------------------- shots
def build_shots(tl):
    shots = []

    # 0-1: cold open in the stadium. Hicks on rat poison, glide to Lorz breaking the tape.
    t_rat = tl.find(0, "rat")
    t_s1 = tl.s(1)

    def open_draw(d, v, T):
        stadium(d, v, "noon", HZ, "1904 OLYMPICS", F)
        ground(d, v, "noon", HZ, road=True, fence=False)
        finish_tape(d, v, 700, HZ, broken=max(0, (T - t_s1 - 0.3) * 3), t=T)
        shadow(d, v, -450, GY, 120)
        HICKS.draw(d, v, -450, GY, S, "slump", "sick", T, prop=bottle_in_hand(skull=True))
        k = spring(T, t_rat)
        if k > 0:
            bottle(d, v, -150, GY - 380, 60 * k, (120, 190, 110, 255), "", F, skull=True, rot=12)
            text(d, v, -150, GY - 700, "RAT POISON", 70 * k, (255, 230, 80, 255), F, stroke_w=7 * k)
        lx = lerp(350, 900, ease_out((T - t_s1) / 1.2)) if T > t_s1 else 350
        shadow(d, v, lx, GY + 20, 110)
        LORZ.draw(d, v, lx, GY + 20, S, "run" if T < t_s1 + 1.1 else "cheer", "smug", T)
    shots.append(Shot("open", 0.0, "noon",
                      [(0, -300, GY - 200, 1.35), (t_rat, -300, GY - 330, 1.75), (t_s1, 700, GY - 250, 1.6),
                       (tl.find(1, "first"), 760, GY - 300, 1.85)], open_draw, trans="cut"))

    # 2: start line in the heat
    t2 = tl.s(2)
    t_deg = tl.find(2, "90")
    t_32 = tl.find(2, "32")
    t_hills = tl.find(2, "dusty")

    def start_draw(d, v, T):
        ground(d, v, "hot", HZ, road=True)
        line(d, v, [(-1600, GY + 60), (1600, GY + 60)], 3.0, (255, 255, 255, 255))
        for k, p in enumerate(CROWD):
            x = -1100 + k * 440
            shadow(d, v, x, GY, 110)
            p.draw(d, v, x, GY, S, "stand", "tired" if k % 2 else "flat", T + k * 0.4, flip=(k % 2 == 1))
            sweat(d, v, x + 50, GY - 470, 14, T + k * 0.3, 2)
        thermometer(d, v, 900, GY - 120, 70, min(1.0, 0.5 + 0.5 * ease_out((T - t_deg) / 0.8)) if T > t_deg else 0.5)
        sign(d, v, -1500, GY - 60, 60, "ST. LOUIS", F, w=7.5, h=2.0)
    shots.append(Shot("start", t2, "hot",
                      [(t2, -900, GY - 260, 1.4), (t_deg, 900, GY - 520, 1.45), (t_32, 0, GY - 420, 0.82),
                       (t_hills, 0, GY - 650, 0.95)], start_draw, bg={"seed": 3}))

    # 3: the one water stop
    t3 = tl.s(3)
    t_pur = tl.find(3, "purpose")

    def water_draw(d, v, T):
        ground(d, v, "hot", HZ, road=True)
        water_barrel(d, v, -250, GY - 20, 55)
        sign(d, v, -250, GY - 300, 45, "WATER: 1", F, w=7, h=2.2, post=False)
        shadow(d, v, 350, GY, 120)
        BOSS.draw(d, v, 350, GY, S * 1.05, "stand", "smug" if T > t_pur else "happy", T, flip=True, prop=clipboard)
        for k in range(3):
            x = -900 + k * 260
            p = CROWD[k + 1]
            p.draw(d, v, x, GY + 120, S * 0.9, "slump", "tired", T + k)
            sweat(d, v, x + 40, GY - 300, 12, T + k * 0.3, 2)
    shots.append(Shot("water", t3, "hot",
                      [(t3, -250, GY - 300, 1.25), (t_pur, 350, GY - 330, 1.9)], water_draw, bg={"seed": 5}))

    # 4-5: Lorz cramps and climbs into a car
    t4 = tl.s(4)
    t_cramp = tl.find(4, "cramp")
    t5 = tl.s(5)
    t_climb = tl.find(5, "climbs")
    car_in, car_go = t5 - 0.5, t_climb + 0.45

    def lorz_draw(d, v, T):
        run_scroll = min(T, t_cramp) - t4
        g = scrolled(v, run_scroll * 650)
        ground(d, g, "afternoon", HZ, road=True)
        if T < t_cramp:
            shadow(d, v, 0, GY, 110)
            LORZ.draw(d, v, 0, GY, S, "run", "happy", T)
            return
        # car arrives from left, stops, then leaves right with Lorz in it
        if T < car_in:
            cx = -2500
        elif T < t_climb:
            cx = lerp(-1700, -330, ease_out((T - car_in) / 0.55))
        elif T < car_go:
            cx = -330
        else:
            cx = -330 + (T - car_go) ** 1.6 * 900
        inside = T >= t_climb + 0.2

        def driver(X):
            if inside:
                LORZ.draw(d, v, X(-3.2, -1.2)[0], X(-3.2, -1.2)[1], S * 0.95, "sit", "smug", T)

        if T >= car_in:
            shadow(d, v, cx, GY, 200)
            car_1904(d, v, cx, GY, 52, T, moving=(T < t_climb or T > car_go), driver=driver)
            if T > car_go:
                for k in range(4):
                    ph = (T * 2 + k / 4) % 1
                    puff(d, v, cx - 260 - ph * 400, GY - 40 - ph * 80, 50 + 60 * ph, int(200 * (1 - ph)))
        if not inside:
            jump = ease_out((T - t_climb) / 0.2) if T > t_climb else 0
            lx = lerp(0, -330, jump)
            shadow(d, v, lx, GY, 110)
            LORZ.draw(d, v, lx, GY - 200 * math.sin(jump * math.pi), S, "stand", "shock" if T < t5 else "smug", T)
            if T < t5:
                sweat(d, v, 40, GY - 470, 16, T, 3)
                text(d, v, 260, GY - 520, "!", 140, (255, 220, 60, 255), F, stroke_w=10)
    shots.append(Shot("lorz", t4, "afternoon",
                      [(t4, 0, GY - 300, 1.45), (t_cramp, 0, GY - 340, 1.9), (t5, -200, GY - 300, 1.15),
                       (t_climb + 0.6, 100, GY - 300, 1.0)], lorz_draw, bg={"seed": 7}))

    # 6-7: Carvajal, the rotten apples, the nap
    t6 = tl.s(6)
    t_eats = tl.find(6, "eats")
    t_rot = tl.find(6, "rotten")
    t7 = tl.s(7)
    t_nap = tl.find(7, "nap")

    def orchard_draw(d, v, T):
        ground(d, v, "afternoon", HZ, road=False, fence=False, grass=(110, 170, 75))
        apple_tree(d, v, -650, GY - 40, 75, seed=2)
        apple_tree(d, v, 300, GY + 40, 90, seed=4)
        if T < t7:
            x = lerp(-300, 60, ease_out((T - t6) / 0.8))
            face = "sick" if T > t_rot else ("happy" if T > t_eats else "flat")
            shadow(d, v, x, GY + 60, 110)
            CARV.draw(d, v, x, GY + 60, S * 1.1, "stand", face, T,
                      arm_up=120 if t_eats - 0.6 < T < t_eats else 0,
                      prop=apple_in_hand((120, 120, 50, 255) if T > t_rot else (215, 45, 45, 255)) if T > t_eats else None)
            if T > t_rot:
                stink(d, v, x + 90, GY - 420, 60, T)
        else:
            lie = ease_out((T - t7) / 0.4)
            CARV.draw(d, v, 80, GY + 60 - 1.4 * S * lie, S * 1.1, "stand", "sleep" if T > t7 + 0.3 else "sick", T, rot=-90 * lie)
            if T > t7 + 0.3:
                zzz(d, v, -300, GY - 120, 70, T, F)
    shots.append(Shot("orchard", t6, "afternoon",
                      [(t6, -200, GY - 320, 1.15), (t_eats, 60, GY - 420, 1.55), (t_rot, 60, GY - 470, 2.0),
                       (t7, -100, GY - 200, 1.3), (t_nap, -180, GY - 180, 1.6)], orchard_draw, bg={"seed": 11}))

    # 8: Len Taunyane chased off course by a dog
    t8 = tl.s(8)
    t_dog = tl.find(8, "dog")

    def dog_draw(d, v, T):
        g = scrolled(v, (T - t8) * 1100)
        ground(d, g, "afternoon", HZ, road=True)
        sign(d, g, 1200, GY - 120, 50, "COURSE  <<", F, w=8, h=2)
        bob = math.sin(T * 14) * 6
        shadow(d, v, 150, GY, 110)
        LEN.draw(d, v, 150, GY + bob, S, "run", "shock", T, speed=1.6)
        sweat(d, v, 180, GY - 470, 14, T, 3)
        shadow(d, v, -420, GY + 30, 120)
        dog(d, v, -420, GY + 30, 34, T)
        speed_lines(d, v, -800, GY - 300, 90, T, 7)
    shots.append(Shot("dog", t8, "afternoon",
                      [(t8, 60, GY - 300, 1.35), (t_dog, -420, GY - 160, 1.9)], dog_draw, bg={"seed": 13}))

    # 9a: the car breaks down, Lorz hops out
    t9 = tl.s(9)
    t_brk = tl.find(9, "breaks")
    t_hop = tl.find(9, "hops")
    t_jog = tl.find(9, "jogs")

    def breakdown_draw(d, v, T):
        g = scrolled(v, (min(T, t_brk) - t9) * 900)
        ground(d, g, "afternoon", HZ, road=True)
        out = T > t_hop

        def driver(X):
            if not out:
                LORZ.draw(d, v, X(-3.2, -1.2)[0], X(-3.2, -1.2)[1], S * 0.95, "sit", "shock" if T > t_brk else "smug", T)
        shadow(d, v, 0, GY, 200)
        car_1904(d, v, 0, GY, 52, T, moving=T < t_brk, broken=T > t_brk, driver=driver)
        if T > t_brk:
            for k in range(5):
                ph = (T * 1.2 + k / 5) % 1
                puff(d, v, 160 + k * 20, GY - 180 - ph * 500, 40 + 70 * ph, int(230 * (1 - ph)), (90, 85, 90))
        if out:
            k = ease_out((T - t_hop) / 0.35)
            x = lerp(-170, 380, k) + (T - t_jog) * 900 * (T > t_jog)
            shadow(d, v, x, GY + 30, 110)
            LORZ.draw(d, v, x, GY + 30 - 220 * math.sin(min(1, k) * math.pi), S, "run", "smug", T)
    shots.append(Shot("breakdown", t9, "afternoon",
                      [(t9, 0, GY - 300, 1.15), (t_brk, 120, GY - 360, 1.55), (t_hop, 250, GY - 300, 1.2)],
                      breakdown_draw, bg={"seed": 7}))

    # 9b-10: stadium, Lorz crosses first, crowd cheers until the car is mentioned
    t_first = tl.find(9, "first")
    t10 = tl.s(10)
    t_some = tl.find(10, "somebody")
    t_car = tl.find(10, "car")

    def finish_draw(d, v, T):
        freeze = min(T, t_some)
        stadium(d, v, "afternoon", HZ, "", F, crowd_t=freeze)
        ground(d, v, "afternoon", HZ, road=True, fence=False)
        finish_tape(d, v, 0, HZ, broken=max(0, (T - t_first) * 3), t=T)
        lx = lerp(-900, 120, ease_out((T - t_jog) / (t_first - t_jog + 0.1)))
        if T > t_first:
            lx = 120 + 200 * ease_out((T - t_first) / 0.8)
        shadow(d, v, lx, GY + 40, 110)
        pose = "run" if T < t_first + 0.4 else "cheer"
        LORZ.draw(d, v, lx, GY + 40, S, pose, "shock" if T > t_car else "smug", T)
        if T > t_car:
            sweat(d, v, lx + 40, GY - 440, 16, T, 3)
        if T > t_first:
            confetti(d, v, 0, GY - 700, 30, T - t_first)
        if T > t_some - 0.2:
            k = ease_out((T - t_some + 0.2) / 0.3)
            fx = lerp(-1300, -520, k)
            shadow(d, v, fx, GY + 60, 110)
            FAN.draw(d, v, fx, GY + 60, S * 1.05, "stand", "shock", T, arm_up=70)
            if T > t_some + 0.2:
                speech(d, v, fx + 40, GY - 640, 70, "THE CAR!", F, tail=(-1, 1))
    shots.append(Shot("finish", t_jog, "afternoon",
                      [(t_jog, -200, GY - 330, 1.25), (t_first, 60, GY - 380, 1.15), (t10, 0, GY - 420, 0.95),
                       (t_some, -250, GY - 400, 1.05), (t_car, 250, GY - 330, 1.9)], finish_draw, bg={"seed": 17}))

    # 11-12: Hicks fed strychnine, egg whites, brandy
    t11 = tl.s(11)
    t_str = tl.find(11, "strychnine")
    t_egg = tl.find(11, "egg")
    t12 = tl.s(12)
    t_bra = tl.find(12, "brandy")

    def hicks_draw(d, v, T):
        ground(d, v, "sunset", HZ, road=True)
        shadow(d, v, 0, GY, 120)
        HICKS.draw(d, v, 0, GY, S * 1.05, "slump", "sick" if T > t_bra else "tired", T,
                   wobble=12 * math.sin(T * 2.3))
        sweat(d, v, 30, GY - 470, 15, T, 3)
        shadow(d, v, -470, GY + 10, 110)
        p1 = None
        if T > t_str - 0.3:
            p1 = bottle_in_hand(skull=True, color=(120, 190, 110, 255))
        if T > t_bra - 0.3:
            p1 = bottle_in_hand(label="BRANDY", color=(150, 90, 40, 255))
        TR1.draw(d, v, -470, GY + 10, S, "stand", "happy", T, arm_up=55 if p1 else 0, prop=p1)
        shadow(d, v, 470, GY + 10, 110)
        TR2.draw(d, v, 470, GY + 10, S, "stand", "happy", T, flip=True, arm_up=55 if T > t_egg - 0.2 else 0,
                 prop=egg_in_hand if T > t_egg - 0.2 else None)
        k = spring(T, t_str)
        if 0 < k and T < t12:
            text(d, v, -260, GY - 860, "STRYCHNINE", 80 * k, (180, 255, 140, 255), F, stroke_w=8 * k)
        k2 = spring(T, t_bra)
        if k2 > 0:
            text(d, v, -260, GY - 860, "+ BRANDY", 85 * k2, (255, 190, 110, 255), F, stroke_w=8 * k2)
    shots.append(Shot("hicks", t11, "sunset",
                      [(t11, 0, GY - 320, 1.2), (t_str, -260, GY - 420, 1.5), (t_egg, 260, GY - 420, 1.5),
                       (t12, 0, GY - 380, 1.3), (t_bra, -230, GY - 440, 1.6)], hicks_draw, bg={"seed": 19}))

    # 13: carried across the line, slowest winning time
    t13 = tl.s(13)
    t_slow = tl.find(13, "slowest")

    def carried_draw(d, v, T):
        stadium(d, v, "sunset", HZ, "", F, crowd_t=T * 0.4)
        ground(d, v, "sunset", HZ, road=True, fence=False)
        x = lerp(-700, 350, min(1, (T - t13) / 2.4))
        finish_tape(d, v, 0, HZ, broken=max(0, (x - 0) / 150))
        for dx_, p in ((-230, TR1), (230, TR2)):
            shadow(d, v, x + dx_, GY + 30, 110)
            p.draw(d, v, x + dx_, GY + 30, S, "run", "tired", T, speed=0.5, flip=dx_ > 0)
        HICKS.draw(d, v, x, GY - 80, S, "carried", "sick", T)
        big_clock(d, v, -200, GY - 1050, 55, "3:28:53")
        stamp(d, v, -60, GY - 800, 66, "SLOWEST EVER", (T - t_slow) / 0.15 if T > t_slow else 0)
    shots.append(Shot("carried", t13, "sunset",
                      [(t13, -250, GY - 380, 1.1), (t_slow, -100, GY - 760, 1.2)], carried_draw, bg={"seed": 23}))

    # 14: wait, his own team poisoned him?
    t14 = tl.s(14)

    def wait_draw(d, v, T):
        ground(d, v, "sunset", HZ, road=True)
        HICKS.draw(d, v, 0, GY, S * 1.1, "sit", "shock", T)
        question_marks(d, v, 0, GY - 540, 50, T)
    shots.append(Shot("wait", t14, "sunset", [(t14, 0, GY - 420, 2.2), (t14 + 0.6, 0, GY - 440, 2.45)], wait_draw,
                      bg={"seed": 19}))

    # 15-16: the explanation (night grade): legal pick-me-up, jump-start
    t15 = tl.s(15)
    t_leg = tl.find(15, "legal")
    t16 = tl.s(16)
    t_jolt = tl.find(16, "jolts")
    t_batt = tl.find(16, "battery")

    def explain_draw(d, v, T):
        ground(d, v, "night", HZ, road=False, fence=False)
        # 1904 drugstore shelf
        poly(d, v, rrect_pts(-1050, GY - 900, -150, GY - 40, 20), (120, 80, 60, 255), 1.2)
        for k, (lab, col) in enumerate([("TONIC", (200, 90, 90, 255)), ("", (120, 190, 110, 255)), ("PEP", (90, 140, 220, 255))]):
            bottle(d, v, -880 + k * 290, GY - 520, 52 if k == 1 else 40, col, lab, F, skull=(k == 1))
        line(d, v, [(-1050, GY - 520), (-150, GY - 520)], 1.6)
        stamp(d, v, -600, GY - 1050, 80, "LEGAL IN 1904", (T - t_leg) / 0.15 if T > t_leg else 0)
        # jump-start
        battery(d, v, 750, GY, 70, T, fontpath=F)
        jolted = T > t_jolt
        hx = 1350
        shadow(d, v, hx, GY, 120)
        HICKS.draw(d, v, hx, GY - (40 * abs(math.sin(T * 30)) if jolted else 0), S * 1.05,
                   "cheer" if jolted else "slump", "shock" if jolted else "tired", T)
        stroke(d, v, [(625, GY - 320), (900, GY - 700), (hx - 60, GY - 330)], (220, 50, 50, 255), 12)
        stroke(d, v, [(875, GY - 320), (1050, GY - 520), (hx + 40, GY - 300)], (40, 40, 45, 255), 12)
        if jolted:
            for k in range(4):
                bolt(d, v, hx - 250 + k * 170, GY - 450 - 80 * (k % 2), 70, seed=int(T * 12) + k)
            core.spark_burst(d, v, hx, GY - 380, 120, T)
    shots.append(Shot("explain", t15, "night",
                      [(t15, -600, GY - 450, 1.3), (t_leg, -600, GY - 650, 1.15), (t16, 1050, GY - 380, 1.15),
                       (t_jolt, 1250, GY - 380, 1.5), (t_batt, 900, GY - 360, 1.2)], explain_draw, bg={"seed": 29}))

    # 17: only 14 of 32 finished
    t17 = tl.s(17)
    t_14 = tl.find(17, "14")

    def board_draw(d, v, T):
        ground(d, v, "afternoon", HZ, road=False, fence=False)
        poly(d, v, rrect_pts(-760, GY - 1500, 760, GY - 20, 30), (40, 45, 60, 255), 1.4)
        out = set([1, 2, 4, 5, 7, 9, 10, 12, 13, 15, 18, 19, 21, 23, 25, 26, 28, 30])  # 18 did not finish
        k = ease_out((T - t_14) / 0.5) if T > t_14 else 0
        for i in range(32):
            r, c = divmod(i, 4)
            x, y = -480 + c * 320, GY - 1360 + r * 160
            gone = i in out and k > 0
            col = (95, 95, 105, 255) if gone else [(250, 200, 160, 255), (210, 160, 120, 255), (160, 110, 75, 255)][i % 3]
            circle(d, v, x, y, 55, col, 0.9)
            if gone:
                line(d, v, [(x - 40 * k, y - 40 * k), (x + 40 * k, y + 40 * k)], 2.2, (230, 50, 50, 255))
                line(d, v, [(x + 40 * k, y - 40 * k), (x - 40 * k, y + 40 * k)], 2.2, (230, 50, 50, 255))
        if k > 0:
            text(d, v, 0, GY - 680, "14 / 32", 230 * spring(T, t_14), (255, 220, 60, 255), F, stroke_w=16)
    shots.append(Shot("board", t17, "afternoon", [(t17, 0, GY - 760, 0.95), (t_14, 0, GY - 720, 1.05)], board_draw,
                      bg={"seed": 31}))

    # 18: the napper came fourth
    t18 = tl.s(18)
    t_4 = tl.find(18, "fourth")

    def fourth_draw(d, v, T):
        ground(d, v, "afternoon", HZ, road=False, fence=False)
        apple_tree(d, v, -850, GY - 20, 80, seed=6)
        podium(d, v, 0, GY, 110, "4TH", (90, 140, 220, 255))
        CARV.draw(d, v, 0, GY - 2.4 * 110, S * 1.1, "stand", "sleep" if T < t_4 else "happy", T,
                  prop=apple_in_hand((215, 45, 45, 255)))
        zzz(d, v, 180, GY - 820, 60, T, F)
        if T > t_4:
            confetti(d, v, 0, GY - 900, 26, T - t_4, seed=8, n=30)
    shots.append(Shot("fourth", t18, "afternoon", [(t18, -150, GY - 520, 1.15), (t_4, 0, GY - 560, 1.5)], fourth_draw,
                      bg={"seed": 37}))

    sfx = [(s.t0 - 0.13, "whoosh") for s in shots[1:] if s.trans == "whip"]
    sfx += [(t_rat, "pop"), (car_in + 0.2, "honk"), (t_brk, "crash"), (t_first, "cheer"), (t_some, "scratch"),
            (t_str, "pop"), (t_slow, "pop"), (t_leg, "pop"), (t_jolt, "zap"), (t_4, "ding")]
    return shots, sfx


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true", help="render a few stills instead of the video")
    ap.add_argument("--out", default=os.path.join(HERE, "video.mp4"))
    a = ap.parse_args()
    voice, tl = tts_sentences(SENTENCES)
    json.dump(tl, open(os.path.join(HERE, "timeline.json"), "w"), indent=1)
    shots, sfx = build_shots(Timeline(tl))
    print(f"narration {tl['end']:.1f}s, {len(shots)} shots")
    if a.preview:
        frames = [int((s.t0 + 0.9) * 30) for s in shots]
        render_video(shots, voice, tl, sfx, a.out, preview_frames=frames)
        print("preview stills in", a.out + ".tmp/preview")
        return
    info = render_video(shots, voice, tl, sfx, a.out)
    json.dump(info, open(os.path.join(HERE, "render_info.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
