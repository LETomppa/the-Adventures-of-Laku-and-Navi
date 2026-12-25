"""Poses for the three dogs, built from cutouts of their real photos."""
import math
from functools import lru_cache

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

from pixel_tools import (add_tufts, bend_neck, cut_part, darken, fill_behind, load_cutout, pixelate, place, place_bent, recolour, rgb, shade,
                         stamp)

LAKU_COAT = ["#1d1518", "#44322c", "#76563f", "#a98459", "#d0ab78", "#ead0a0", "#f8ebcb"]
NAVI_COAT = ["#09080b", "#151318", "#242126", "#373136", "#504847", "#756a65"]
LOGAN_COAT = ["#2a1812", "#6b4329", "#a87741", "#d2a462", "#ebc788", "#f8e4b6", "#fff6df"]
REDS = ["#8f1420", "#d3202c", "#f0555a"]
BLUES = ["#14607c", "#2389ac", "#4bb4d2"]
PINKS = ["#c9525f", "#f08a92"]
HARNESS_BLACK, HARNESS_TRIM, WHITE = "#17171d", "#a9afbf", "#ffffff"
OUTLINES = {"laku": "#2b1a16", "navi": "#050407", "logan": "#3b2416"}
PINK_HUES, RED_HUES, BLUE_HUES = (-40, 30), (-20, 15), (-180, -140)

HEADS = {
    "navi": {"outline": [(530, 60), (880, 60), (880, 300), (850, 390), (800, 440), (740, 465), (660, 465),
                         (610, 440), (560, 380), (530, 300)],
             "centre": (703, 290), "scale": 0.68, "eyes": [(645, 275), (762, 272)], "nose": (701, 332),
             "mouth": (703, 405)},
    "laku": {"outline": [(3, 5), (150, 5), (151, 90), (143, 130), (120, 162), (82, 172), (44, 163), (24, 135), (3, 90)],
             "centre": (79, 95), "scale": 1.33, "eyes": [(55, 100), (106, 97)], "nose": (81, 122),
             "mouth": (82, 146)},
}
PROFILES = {
    "navi": {"outline": [(715, 170), (660, 150), (640, 30), (560, 90), (490, 70), (435, 0), (398, 70), (400, 190),
                         (392, 270), (410, 325), (460, 360), (560, 385), (640, 372), (690, 330), (718, 250)],
             "centre": (540, 215), "scale": 0.69, "eye": (590, 180), "nose": (677, 200), "mouth": (668, 296)},
    "laku": {"outline": [(518, 270), (480, 228), (440, 205), (372, 125), (374, 8), (310, 38), (250, 60), (180, 5),
                         (138, 90), (90, 150), (62, 270), (80, 350), (160, 405), (280, 418), (400, 400), (495, 360)],
             "centre": (290, 220), "scale": 0.44, "eye": (348, 222), "nose": (488, 292), "mouth": (462, 350)},
    "logan": {"outline": [(395, 120), (440, 60), (500, 25), (600, 25), (700, 50), (700, 235), (590, 222), (560, 245),
                          (500, 262), (450, 235), (415, 190)],
              "centre": (470, 220), "scale": 1.0, "eye": (547, 72), "nose": (668, 88), "mouth": (610, 175)},
}

# how each side view is cut up: every part has an outline and the point it turns around
RIGS = {
    "navi": {
        "size": (96, 74), "zoom": 8, "corner": (-10, 30), "level": 7, "centre": (330, 420), "head": (522, 292),
        "parts": {
            "tail": ([(120, 80), (220, 80), (222, 262), (195, 285), (150, 275), (140, 200)], (185, 268)),
            "torso": ([(150, 256), (190, 246), (222, 246), (400, 285), (520, 285), (530, 440), (500, 478), (440, 480),
                       (372, 492), (300, 464), (240, 452), (170, 446), (105, 415), (100, 320)], (330, 420)),
            "front": ([(396, 410), (478, 410), (474, 500), (478, 545), (494, 565), (494, 600), (420, 600), (412, 540),
                       (398, 480)], (435, 440)),
            "back": ([(196, 395), (288, 400), (262, 470), (240, 500), (268, 512), (272, 548), (200, 548), (196, 480)],
                     (240, 430)),
        },
        # part, shift from its place in the photo, brightness
        "legs": [("back", (-20, 14), 0.62), ("front", (52, -14), 0.62), ("back", (-52, 22), 1), ("front", (0, 0), 1)],
    },
    "laku": {
        "size": (96, 74), "zoom": 7, "corner": (-48, -46), "level": 0, "centre": (250, 230), "head": (432, 98),
        "parts": {
            "tail": ([(80, 0), (125, 0), (148, 80), (152, 140), (140, 168), (100, 185), (82, 150)], (118, 165)),
            "torso": ([(96, 160), (140, 136), (300, 125), (375, 105), (440, 130), (475, 190), (470, 270), (440, 300),
                       (400, 318), (360, 330), (300, 338), (250, 312), (190, 300), (150, 290), (112, 262), (88, 220)],
                      (250, 230)),
            "low torso": ([(96, 160), (140, 136), (300, 125), (345, 138), (400, 175), (440, 225), (462, 280),
                           (440, 318), (360, 338), (300, 338), (250, 312), (190, 300), (120, 330), (48, 322),
                           (60, 250), (76, 195)], (250, 230)),
            "neck": ([(330, 118), (400, 100), (455, 120), (462, 215), (330, 225)], (395, 170)),
            # legs reach up to the shoulder and hip; then the points where they turn: root, two joints and the paw
            "front": ([(322, 200), (350, 160), (400, 160), (420, 220), (400, 280), (372, 300), (362, 340), (374, 400),
                       (392, 445), (328, 456), (318, 400), (298, 340), (302, 270)],
                      (370, 200), (338, 312), (340, 392), (355, 452)),
            "front far": ([(366, 280), (390, 200), (460, 200), (470, 250), (438, 290), (422, 340), (420, 398),
                           (446, 428), (440, 446), (372, 440), (368, 400)],
                          (425, 220), (400, 315), (394, 385), (405, 442)),
            "back": ([(48, 262), (60, 210), (84, 150), (140, 140), (176, 200), (160, 270), (112, 325), (62, 372),
                      (58, 400), (72, 442), (8, 442), (12, 390), (26, 335)],
                     (115, 190), (85, 310), (42, 375), (40, 440)),
            "back far": ([(108, 270), (120, 190), (190, 190), (196, 280), (190, 330), (130, 362), (128, 395),
                          (142, 432), (82, 432), (84, 390), (98, 350)],
                         (155, 210), (145, 320), (108, 372), (112, 430)),
        },
        "legs": [("back far", (0, 6), 0.8), ("front far", (0, 0), 0.8), ("back", (0, 4), 1), ("front", (0, 0), 1)],
    },
    "logan": {
        "size": (108, 92), "zoom": 8, "corner": (-120, 0), "level": 0, "centre": (290, 280), "head": (470, 220),
        "parts": {
            "tail": ([(-120, 90), (90, 90), (90, 280), (-120, 280)], (62, 236)),
            "torso": ([(58, 260), (70, 190), (90, 150), (200, 118), (300, 140), (390, 100), (440, 50), (600, 20),
                       (720, 40), (720, 240), (560, 240), (540, 330), (505, 365), (470, 440), (420, 482), (300, 472),
                       (240, 420), (180, 425), (140, 410), (100, 350)], (290, 280)),
            "front": ([(318, 300), (335, 225), (380, 205), (402, 240), (438, 285), (440, 350), (410, 420), (388, 450), (366, 490),
                       (366, 640), (396, 680), (396, 722), (318, 722), (312, 500), (304, 420)],
                      (392, 260), (345, 445), (340, 610), (356, 718)),
            "front far": ([(400, 400), (430, 300), (500, 290), (540, 340), (512, 400), (486, 480), (492, 640),
                           (548, 680), (548, 722), (455, 722), (452, 600), (425, 480)],
                          (470, 320), (462, 460), (468, 610), (505, 718)),
            "back": ([(22, 330), (30, 230), (70, 160), (150, 150), (190, 220), (180, 320), (150, 400), (130, 440),
                      (88, 520), (84, 580), (110, 672), (22, 672), (42, 560), (24, 440)],
                     (115, 225), (85, 425), (60, 560), (62, 660)),
        },
        "legs": [("back", (62, 34), 0.86), ("front far", (0, -4), 0.88), ("back", (0, 46), 1), ("front", (0, 0), 1)],
    },
}
# real sitting and lying bodies: photo, its stretch, sprite pixel size, top left corner, place and tilt of the head
RESTING = {
    ("laku", "sit"): {"photo": "sitting_terrier", "stretch": (1, 1), "zoom": 11, "corner": (-190, -86),
                      "head": (505, 165), "head_scale": 0.69, "tilt": 0, "tag": (505, 385)},
    ("navi", "sit"): {"photo": "sitting_terrier", "stretch": (1, 1), "zoom": 13, "corner": (-286, -202),
                      "head": (520, 185), "head_scale": 1.12, "tilt": 0},
    ("laku", "lie"): {"photo": "lying_dog", "stretch": (0.9, 1.15), "zoom": 8, "corner": (-116, -195), "size": (120, 74),
                      "head": (590, 236), "head_scale": 0.5, "tilt": 6, "tail": (96, 192), "tail_turn": -130},
}
# poses made from one whole photo: sprite pixel size, frame size, row of the ground, where the neck bends,
# height of the chin, eyes, nose, and the tail with the point it turns around
WHOLE = {
    ("logan", "guard"): {"zoom": 11, "tag": (1036, 300), "size": (124, 104), "ground": 101, "neck": (930, 420), "chin": 215,
                         "eyes": [(1091, 92)], "nose": None,
                         "tail": ([(0, 940), (330, 940), (425, 960), (425, 1080), (0, 1080)], (420, 1005))},
    ("navi", "guard"): {"zoom": 14, "size": (66, 80), "ground": 76, "neck": (480, 480), "chin": 350,
                        "eyes": [(590, 180)], "nose": (676, 205),
                        "tail": ([(0, 590), (150, 610), (175, 660), (150, 700), (0, 700)], (165, 660))},
    ("logan", "behind"): {"zoom": 12, "size": (102, 144), "ground": 141, "neck": (850, 590), "chin": 500,
                          "eyes": [], "nose": None,
                          "tail": ([(0, 1560), (250, 1560), (308, 1650), (308, 1839), (0, 1839)], (298, 1710))},
    ("navi", "behind"): {"zoom": 10, "size": (68, 114), "ground": 111, "neck": (330, 330), "chin": 215,
                         "eyes": [], "nose": None, "label": (166, 378), "tail": None},
    ("laku", "look"): {"zoom": 10, "tag": (742, 330), "size": (96, 74), "ground": 70, "neck": (690, 350), "chin": 290,
                       "eyes": [(669, 161), (763, 157)], "nose": (720, 202),
                       "tail": ([(0, 210), (75, 130), (118, 150), (112, 260), (50, 370), (0, 370)], (112, 180))},
    ("navi", "look"): {"zoom": 9, "size": (96, 74), "ground": 68, "neck": (200, 270), "chin": 215,
                       "eyes": [(155, 108), (218, 107)], "nose": (180, 143),
                       "tail": ([(20, 45), (60, 45), (108, 140), (100, 200), (66, 205)], (92, 190))},
}
EYE_KEYS = {"laku": {"k": "#1d1518", "w": WHITE, "s": "#a98459", "b": "#4a2c1c"},
            "navi": {"k": "#050407", "w": WHITE, "s": "#504847", "b": "#6b3d1c"},
            "logan": {"k": "#2a1812", "w": WHITE, "s": "#d2a462", "b": "#6b3a1e"}}

SECURITY_LETTERS = ["### ### ### # # ##  # ### # #", "#   #   #   # # # # #  #  # #",
                    "### ##  #   # # ##  #  #   # ", "  # #   #   # # # # #  #   # ",
                    "### ### ### ### # # #  #   # "]

SIDE_PALETTES = {"navi": NAVI_COAT + PINKS + [HARNESS_BLACK, HARNESS_TRIM, WHITE], "laku": LAKU_COAT + PINKS + [HARNESS_BLACK],
                 "logan": LOGAN_COAT + PINKS + [HARNESS_BLACK]}

STAND = {"legs": [(0, 0)] * 4, "body": (0, 0), "pitch": 0, "head": (0, 0), "tilt": 0, "tail": 0,
         "eyes": "open", "mouth": "own", "posture": "stand"}


def pose(**changes):
    return {**STAND, **changes}


# ---------- colours and body parts ----------

@lru_cache(None)
def navi_face():
    face = recolour(load_cutout("navi_face", trim=2), NAVI_COAT, gamma=0.62,
                    accents=[((640, 360, 760, 460), PINK_HUES, 1.15), ((590, 470, 810, 570), RED_HUES, 1.0)])
    return add_tufts(face, [(668, 164), (694, 156), (722, 160), (742, 155)], 184, NAVI_COAT[3:4], 20)


@lru_cache(None)
def laku_shaggy():
    """The kitchen photo, with the shadow on the chest lifted."""
    photo = np.asarray(load_cutout("laku_shaggy"), float).copy()
    rows = np.arange(photo.shape[0])
    lift = 1 + 0.75 * np.clip((rows - 165) / 25, 0, 1)
    photo[..., :3] = (photo[..., :3] * lift[:, None, None]).clip(0, 255)
    face = recolour(Image.fromarray(photo.astype(np.uint8), "RGBA"), LAKU_COAT, gamma=0.9)
    return add_tufts(face, [(50, 21), (64, 17), (76, 20), (88, 21)], 32, LAKU_COAT[4:6], 11)


@lru_cache(None)
def logan_sitting():
    return recolour(load_cutout("logan_sitting", trim=2), LOGAN_COAT, gamma=1.2,
                    accents=[((495, 610, 625, 760), PINK_HUES, 1.1)])


def head_photo(name):
    return navi_face() if name == "navi" else laku_shaggy()


@lru_cache(None)
def head_part(name):
    return cut_part(head_photo(name), HEADS[name]["outline"], feather=5 if name == "navi" else 2)


@lru_cache(None)
def profile_part(name):
    """The head seen from the side, facing right."""
    outline = PROFILES[name]["outline"]
    if name == "logan":
        return cut_part(side_photo("logan"), outline, feather=2)
    photo = load_cutout(f"{name}_profile", trim=2)
    if name == "navi":
        return cut_part(recolour(photo, NAVI_COAT, gamma=0.6, brightest=99, even_light=0.35,
                                 accents=[((600, 270, 690, 330), PINK_HUES, 1.25)]), outline, 3)
    for ear in ([(240, 120), (182, 0), (130, 80), (155, 165), (205, 185)], [(380, 0), (322, 30), (318, 95), (366, 130)]):
        photo = shade(photo, ear, 0.25)
    photo = shade(photo, [(540, 250), (470, 255), (405, 300), (345, 345), (345, 420), (520, 420)], 0.3, 14)
    return cut_part(recolour(photo, LAKU_COAT, gamma=0.85), outline, 2)


@lru_cache(None)
def side_photo(name):
    """The whole dog from the side, facing right and in its own colours."""
    if name == "laku":
        return recolour(load_cutout("laku_side"), LAKU_COAT, gamma=1.0, darkest=0, even_light=0.35)
    if name == "logan":
        return logan_side_photo()
    photo = load_cutout("navi_side", flip=True, trim=1)
    # the leash is hidden under a copy of the fur next to it
    leash = [(436, 282), (458, 282), (516, 502), (500, 502), (440, 335)]
    photo = cover(photo, leash, (30, 0))
    pen = ImageDraw.Draw(photo)
    pen.polygon([(402, 392), (408, 372), (484, 402), (478, 436)], fill=(24, 24, 30, 255))
    photo = recolour(photo, NAVI_COAT, gamma=0.75)
    pen = ImageDraw.Draw(photo)
    pen.line([(402, 292), (390, 330), (384, 370), (392, 414)], fill=(*rgb(HARNESS_TRIM), 255), width=10)
    pen.line([(414, 434), (446, 450), (474, 452)], fill=(*rgb(HARNESS_TRIM), 255), width=9)
    for offset, width in ((0, 15), (24, 7), (40, 15), (64, 7)):
        top = 392 + offset * 0.4
        pen.polygon([(402 + offset, top), (402 + offset + width, top + width * 0.4),
                     (400 + offset + width, top + 16 + width * 0.4), (400 + offset, top + 16)], fill=(*rgb(WHITE), 255))
    return photo


def logan_side_photo():
    photo = load_cutout("logan_side", trim=1)
    # chain and tags are covered with plain fur
    photo = cover(photo, [(388, 150), (410, 150), (460, 250), (550, 240), (550, 300), (520, 345), (470, 350), (405, 260)],
                  (-60, 105))
    photo = cover(photo, [(108, 372), (124, 325), (150, 300), (185, 322), (215, 372)], (70, -90))
    photo = shade(photo, [(456, 66), (428, 108), (404, 150), (436, 184), (460, 224), (476, 196), (472, 130), (468, 88)],
                  0.8, 3)
    photo = recolour(photo, LOGAN_COAT, gamma=1.75, darkest=0.5, brightest=99, even_light=0.4)
    pen = ImageDraw.Draw(photo)
    pen.polygon([(548, 160), (600, 152), (650, 158), (655, 176), (600, 186), (566, 182)], fill=(*rgb(PINKS[1]), 255))
    pen.line([(560, 180), (600, 184), (652, 174)], fill=(*rgb(PINKS[0]), 255), width=8)
    # the camera looked down on the hind legs, so the rear is lowered to level ground
    pixels = np.asarray(photo)
    level = np.zeros_like(pixels)
    for column in range(photo.width):
        drop = round(max(0, 350 - column) * 0.2)
        level[drop:, column] = pixels[:photo.height - drop, column]
    photo = Image.fromarray(level, "RGBA")
    alpha = photo.getchannel("A")
    collar = Image.new("RGBA", photo.size)
    ImageDraw.Draw(collar).line([(392, 160), (420, 215), (462, 262), (508, 284), (560, 282)],
                                fill=(*rgb(HARNESS_BLACK), 255), width=17)
    photo.alpha_composite(collar)
    photo.putalpha(alpha)
    return photo


@lru_cache(None)
def side_parts(name):
    photo = side_photo(name)
    parts = {part: cut_part(photo, outline, 3) for part, (outline, *_) in RIGS[name]["parts"].items()}
    if name == "logan":
        parts["torso"] = fill_behind(parts["torso"], PROFILES["logan"]["outline"])
        parts["tail"] = logan_tail()
    return parts


@lru_cache(None)
def shaded_part(name, part, brightness):
    return darken(side_parts(name)[part], brightness)


def logan_tail():
    """The tail is hidden in the photo, so it is added: thick at the base, thin at the tip."""
    margin = 120
    tail = Image.new("RGBA", (709 + margin, 733))
    draw_tail(tail, [(x + margin, y) for x, y in ((75, 232), (40, 214), (8, 190), (-18, 160))], (40, 33, 25, 11))
    return tail


def draw_tail(canvas, line, widths):
    """A smooth tail along a line of points, lighter towards the top."""
    pen = ImageDraw.Draw(canvas)
    for colour, thickness, drop in ((LOGAN_COAT[3], 1.0, 4), (LOGAN_COAT[4], 0.75, 0), (LOGAN_COAT[5], 0.4, -5)):
        for start, end, wide, narrow in zip(line, line[1:], widths, widths[1:]):
            for step in range(12):
                x, y = np.array(start) + (np.array(end) - start) * step / 11 + (0, drop)
                radius = (wide + (narrow - wide) * step / 11) / 2 * thickness
                pen.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(*rgb(colour), 255))


def cover(photo, polygon, offset):
    """Hide an area under a copy of the picture taken a short distance away."""
    moved = Image.new("RGBA", photo.size)
    moved.paste(photo, (-offset[0], -offset[1]))
    patch = cut_part(moved, polygon, feather=3)
    result = photo.copy()
    result.alpha_composite(patch)
    return result


# ---------- finishing touches on real pixels ----------

def draw_eyes(sprite, name, points, state, large=False):
    """The photos lose the sparkle in the eyes when they shrink, so it is put back by hand."""
    key = EYE_KEYS[name]
    for x, y in points:
        if state == "closed":
            if large and name == "logan":
                stamp(sprite, x - 3, y - 2, ["sssssss", "sssssss", "ksssssk", " kkkkk "], key)
                continue
            rows = [" sss ", "sssss", "ksssk", " kkk "] if large else ["sss", "sss", "kkk"]
            stamp(sprite, x - (2 if large else 1), y - (2 if large else 1), rows, key)
        elif large and name == "logan":
            stamp(sprite, x - 3, y - 2, [" kkkk ", "kbwkbk", "kbkkbk", " kkkk "], key)
        elif large:
            stamp(sprite, x - 2, y - 2, [" kkk ", "kkwkk", "kbkbk", " kkk "], key)
        else:
            stamp(sprite, x - 0.5, y - 0.5, ["wk", "kk"], key)


def draw_nose(sprite, name, point, large=False):
    key = {"k": "#050407", "g": "#6f6a75" if name == "navi" else "#6b5a5a"}
    if large:
        stamp(sprite, point[0] - 4, point[1] - 3, [" kkkkkk ", "kkggggkk", "kkkkkkkk", "kkkkkkkk", " kkkkkk ", "   kk   "],
              key)
    else:
        stamp(sprite, point[0] - 1, point[1] - 1, ["kgk", "kkk", " k "], key)


# ---------- side view ----------

def turned_by(offset, angle):
    """Where a point ends up after turning; a positive angle moves the paws backwards."""
    radians = math.radians(angle)
    return np.array([offset[0] * math.cos(radians) - offset[1] * math.sin(radians),
                     offset[0] * math.sin(radians) + offset[1] * math.cos(radians)])


def split_leg(leg, knee, ankle, overlap=12):
    """Cut a leg at its two joints, with a small overlap so no gap opens when it bends."""
    pieces = []
    for top, bottom in ((0, knee[1] + overlap), (knee[1] - overlap, ankle[1] + overlap), (ankle[1] - overlap, leg.height)):
        piece = Image.new("RGBA", leg.size)
        piece.paste(leg.crop((0, top, leg.width, bottom)), (0, top))
        pieces.append(piece)
    return pieces


@lru_cache(None)
def resting_body(name, posture):
    """A sitting or lying body in the dog's own colours, with the head removed, and its tail."""
    rest = RESTING[name, posture]
    photo = load_cutout(rest["photo"], trim=1)
    coat = LAKU_COAT if name == "laku" else NAVI_COAT
    if posture == "sit":
        photo = cover(photo, [(385, 290), (470, 330), (560, 330), (600, 400), (560, 400), (450, 380), (385, 330)], (-20, 90))
        # the camera looked down, so the front legs are shortened to stand level with the haunch
        photo = shorten_below(photo, 560, 0.48, 290, 450)
        photo = shorten_below(photo, 590, 0.75, 450, 620)
        photo = recolour(photo, coat[2:] if name == "laku" else coat, gamma=0.8 if name == "laku" else 1.0, even_light=0.8)
        # the edge of the thigh against the belly
        thigh = [(150, 452), (205, 440), (252, 475), (280, 540), (284, 640), (262, 640), (262, 548), (236, 494), (200, 460)]
        photo = shade(photo, thigh, 0.72, 5)
        neck = [(300, 60), (560, 60), (560, 330), (470, 330), (400, 300), (330, 230)]
        gone = [(200, 0), (801, 0), (801, 400), (600, 400), (575, 330), (540, 280), (540, 200), (340, 190), (270, 215)]
        tail, slope = [(0, 440), (100, 440), (118, 500), (100, 560), (0, 560)], -0.12
    else:
        photo = cover(photo, [(548, 140), (575, 140), (575, 305), (548, 305)], (-34, 0))
        photo = recolour(photo, coat[1:], gamma=0.9, even_light=0.45)
        neck = [(490, 60), (620, 60), (620, 200), (590, 195), (560, 170)]
        gone = [(370, 0), (797, 0), (797, 195), (610, 195), (585, 150), (510, 112), (370, 106)]
        tail, slope = [(0, 150), (70, 160), (88, 215), (62, 262), (0, 280)], 0.06
    if name == "navi":
        draw_sitting_harness(photo)
    tail_part = cut_part(photo, tail, 2)
    body = fill_behind(photo, neck, inset=4)
    clear = Image.new("L", body.size, 255)
    for area in (tail, gone):
        ImageDraw.Draw(clear).polygon(area, fill=0)
    body.putalpha(ImageChops.multiply(body.getchannel("A"), clear))
    tilt_ground = (1, 0, 0, -slope, 1, slope * 280)
    return tuple(part.transform(part.size, Image.AFFINE, tilt_ground, Image.BICUBIC) for part in (body, tail_part))


def shorten_below(photo, start, amount, left, right):
    """Squeeze the part of a leg below a line."""
    leg = photo.crop((left, start, right, photo.height))
    result = photo.copy()
    result.paste((0, 0, 0, 0), (left, start, right, photo.height))
    result.paste(leg.resize((leg.width, round(leg.height * amount)), Image.LANCZOS), (left, start))
    return result


def draw_sitting_harness(photo):
    silhouette = photo.getchannel("A")
    pen = ImageDraw.Draw(photo)
    pen.polygon([(300, 200), (262, 330), (268, 420), (350, 462), (470, 474), (620, 440), (620, 300)],
                fill=(*rgb(HARNESS_TRIM), 255))
    pen.polygon([(310, 200), (276, 335), (282, 410), (356, 448), (470, 460), (620, 426), (620, 300)],
                fill=(*rgb(HARNESS_BLACK), 255))
    photo.putalpha(silhouette)


# the sitting dog's leg that can be lifted
FAR_FRONT_LEG = [(505, 430), (590, 400), (585, 450), (556, 520), (606, 600), (606, 655), (486, 655), (468, 570), (500, 520)]


def draw_resting(name, stance):
    """Sitting or lying from the side. Only the head, tail and eyes move."""
    rest, head = RESTING[name, stance["posture"]], PROFILES[name]
    size = rest.get("size", RIGS[name]["size"])
    zoom, stretch, margin = rest["zoom"], np.array(rest["stretch"]), np.array([300, 300])
    body, tail = resting_body(name, stance["posture"])
    whole = Image.new("RGBA", body.size)
    if stance.get("paw"):
        shoulder = (530, 470)
        place(whole, cut_part(body, FAR_FRONT_LEG, 2), shoulder, shoulder, -stance["paw"])
        rest_of_body = np.array(body)
        lifted = Image.new("L", body.size)
        ImageDraw.Draw(lifted).polygon(FAR_FRONT_LEG, fill=255)
        rest_of_body[(np.asarray(lifted) > 0) & (np.mgrid[0:body.height, 0:body.width][0] > 490), 3] = 0
        body = Image.fromarray(rest_of_body, "RGBA")
    whole.alpha_composite(body)
    pivot = (100, 505) if stance["posture"] == "sit" else (75, 200)
    behind = Image.new("RGBA", body.size)
    if "tail" not in rest:
        place(behind, tail, pivot, pivot, stance["tail"])
    behind.alpha_composite(whole)
    whole = behind.resize(tuple(np.round(np.array(body.size) * stretch).astype(int)), Image.LANCZOS)
    canvas = Image.new("RGBA", (1700, 1500))
    if "tail" in rest:
        # the photo has no whole tail, so the dog's own tail rests on the floor
        place(canvas, side_parts(name)["tail"], RIGS[name]["parts"]["tail"][1], tuple(margin + rest["tail"]),
              rest["tail_turn"] + stance["tail"], zoom / RIGS[name]["zoom"])
    canvas.alpha_composite(whole, tuple(margin))
    nod = np.round(np.array(stance["head"], float) / zoom) * zoom
    target = margin + rest["head"] + nod
    tilt = rest["tilt"] + stance["tilt"]
    place(canvas, profile_part(name), head["centre"], tuple(target), tilt, rest["head_scale"])
    corner = margin + rest["corner"]
    sprite = pixelate(canvas.crop((*corner, *(corner + np.array(size) * zoom))), size, SIDE_PALETTES[name], OUTLINES[name])

    def on_sprite(point):
        return (turned_by(np.subtract(point, head["centre"]) * rest["head_scale"], tilt) + target - corner) / zoom

    draw_eyes(sprite, name, [on_sprite(head["eye"])], stance["eyes"])
    stamp(sprite, *(on_sprite(head["nose"]) - 1), ["gk", "kk"], {"k": "#050407", "g": "#6f6a75"})
    draw_side_mouth(sprite, on_sprite(head["mouth"]), stance["mouth"])
    if name == "navi":
        stamp(sprite, 46, 44, ["## # ## # ##", "## # ## # ##"], {"#": WHITE})
    if "tag" in rest:
        stamp(sprite, *((margin + rest["tag"] - corner) / zoom), ["r r", "rrr", " r "], {"r": REDS[1]})
    return sprite


def draw_side(name, stance):
    """Dog from the side, looking ahead."""
    rig, parts, margin = RIGS[name], side_parts(name), np.array([200, 200])
    zoom, centre = rig["zoom"], np.array(rig["centre"]) + margin
    canvas = Image.new("RGBA", (1200, 1200))

    def attach(part, angle=0, move=(0, 0), brightness=1, scale=1.0):
        pivot = np.array(rig["parts"][part][1])
        source_pivot = pivot + (120, 0) if (name, part) == ("logan", "tail") else pivot
        image = parts[part] if brightness == 1 else darken(parts[part], brightness)
        place(canvas, image, tuple(source_pivot), tuple(pivot + margin + move), angle, scale)

    legs = list(zip(rig["legs"], stance["legs"]))
    def attach_leg(part, move, brightness, angle, lift, bends=(0, 0)):
        _, root, *joints = rig["parts"][part]
        image, target = shaded_part(name, part, brightness), np.array(root) + margin + move + (0, lift)
        if len(joints) < 3 or not angle:
            place(canvas, image, root, tuple(target), angle)
            return
        # from the paw up, so every piece covers the top of the one below
        thigh, shin, foot = split_leg(image, joints[0], joints[1])
        knee = target + turned_by(np.subtract(joints[0], root), angle)
        ankle = knee + turned_by(np.subtract(joints[1], joints[0]), angle + bends[0])
        place_bent(canvas, foot, joints[1], ankle, angle + bends[0], bends[1], 0.5 * zoom * 6)
        place_bent(canvas, shin, joints[0], knee, angle, bends[0], zoom * 6)
        place_bent(canvas, thigh, root, target, 0, angle, math.dist(root, joints[0]) * 0.9)

    for (part, move, brightness), leg in legs[:2]:
        attach_leg(part, move, brightness, *leg)
    attach("tail", stance["tail"])
    if stance["posture"] == "head down":
        attach("low torso")
        attach("neck", 62, (44, 78))
    else:
        attach("torso")
    for (part, move, brightness), leg in legs[2:]:
        attach_leg(part, move, brightness, *leg)

    # whole-pixel steps keep the fur from flickering between frames
    def snapped(offset):
        return np.round(np.array(offset, float) / zoom) * zoom

    turned = Image.new("RGBA", canvas.size)
    turn = rig["level"] + stance["pitch"]
    shift = snapped(stance["body"])
    place(turned, canvas, tuple(centre), tuple(centre + shift), -turn)
    radians = math.radians(turn)
    neck = np.array(rig["head"]) - rig["centre"]
    neck = snapped((neck[0] * math.cos(radians) + neck[1] * math.sin(radians),
                    -neck[0] * math.sin(radians) + neck[1] * math.cos(radians)))
    head = PROFILES[name]
    head_centre = centre + neck + shift + snapped(stance["head"])
    tilt = stance["tilt"] + (-stance["pitch"] if name == "logan" else 0)
    place(turned, profile_part(name), head["centre"], tuple(head_centre), tilt, head["scale"])

    corner, size = margin + rig["corner"], rig["size"]
    frame = turned.crop((*corner, corner[0] + size[0] * zoom, corner[1] + size[1] * zoom))
    sprite = pixelate(frame, size, SIDE_PALETTES[name], OUTLINES[name])

    def on_sprite(point):
        return (turned_by(np.subtract(point, head["centre"]) * head["scale"], tilt) + head_centre - corner) / zoom

    draw_eyes(sprite, name, [on_sprite(head["eye"])], stance["eyes"])
    stamp(sprite, *(on_sprite(head["nose"]) - 1), ["gk", "kk"], {"k": "#050407", "g": "#6f6a75"})
    draw_side_mouth(sprite, on_sprite(head["mouth"]), stance["mouth"])
    if name != "navi" and stance["head"][1] < 30:
        tag = np.array((8, 96) if name == "laku" else (52, 78))
        stamp(sprite, *((centre + neck + shift + tag - corner) / zoom), ["r r", "rrr", " r "], {"r": REDS[1]})
    return sprite


def draw_side_mouth(sprite, point, state):
    key = {"p": PINKS[1], "d": PINKS[0], "k": "#1a0c10", "w": "#fff6e6"}
    if state == "bark":
        stamp(sprite, point[0] - 3, point[1] - 1, [" kkwk", "kpppk", " kdpp", "  kk "], key)
    if state == "lick low":
        stamp(sprite, point[0] - 1, point[1] - 1, ["ppp  ", " pppp", "  ddp"], key)
    if state == "lick high":
        stamp(sprite, point[0] - 1, point[1] - 5, ["      pp", "     ppp", "    ppp ", "  pppp  ", "ppppd   ", " pdd    "],
              key)


@lru_cache(None)
def sitting_layers(name):
    """Body without a head, and the head on its own."""
    if name == "logan":
        photo, zoom, box, offset = logan_sitting(), 10, (360, 380, 940, 1370), (0, 0)
        outline = [(380, 400), (800, 400), (800, 640), (715, 680), (640, 770), (500, 770), (380, 640)]
        head, pivot, middle, scale = cut_part(photo, outline, 6), (590, 700), (590, 700), 1
        body = fill_behind(photo, outline, inset=14, top=640)
        features, palette = ([(508, 512), (633, 513)], None), LOGAN_COAT + PINKS
    elif name == "laku":
        photo, zoom, box, offset = laku_shaggy(), 5, (0, 0, 235, 345), (15, 25)
        head, pivot, middle, scale = head_part("laku"), (80, 165), (95, 190), 1.1
        body = fill_behind(photo, HEADS["laku"]["outline"], inset=5, top=140)
        features, palette = (HEADS["laku"]["eyes"], HEADS["laku"]["nose"]), LAKU_COAT + REDS
    else:
        photo, zoom, box, offset = recolour(load_cutout("navi_sitting", trim=3), NAVI_COAT, gamma=0.7), 14, \
            (835, 40, 1339, 936), (0, 0)
        pen = ImageDraw.Draw(photo)
        pen.polygon([(918, 440), (1130, 440), (1112, 600), (940, 600)], fill=(*rgb(HARNESS_TRIM), 255))
        pen.polygon([(930, 440), (1118, 440), (1101, 586), (951, 586)], fill=(*rgb(HARNESS_BLACK), 255))
        for start, width in ((961, 27), (1003, 13), (1031, 27), (1073, 13)):
            pen.rectangle((start, 530, start + width, 557), fill=(*rgb(WHITE), 255))
        head, pivot, middle, scale = head_part("navi"), (703, 440), (1035, 450), 1.0
        body = without_head(photo, 430)
        features = HEADS["navi"]["eyes"], HEADS["navi"]["nose"]
        palette = NAVI_COAT + PINKS + [HARNESS_BLACK, HARNESS_TRIM, WHITE]
    canvas = Image.new("RGBA", (1500, 1400))
    canvas.alpha_composite(body, offset)
    return canvas, head, zoom, box, pivot, middle, scale, features, palette


def draw_sitting(name, stance):
    """Sitting and looking at us. Only the head moves, in whole pixels."""
    body, head, zoom, box, pivot, middle, scale, features, palette = sitting_layers(name)
    canvas = body.copy()
    middle = np.array(middle) + (0, zoom if stance["head"][1] else 0)
    place(canvas, head, pivot, tuple(middle), stance["tilt"], scale)
    size = ((box[2] - box[0]) // zoom, (box[3] - box[1]) // zoom)
    sprite = pixelate(canvas.crop(box), size, palette, OUTLINES[name])

    def on_sprite(point):
        lean = math.radians(stance["tilt"])
        x, y = (np.array(point) - pivot) * scale
        turned = np.array([x * math.cos(lean) - y * math.sin(lean), x * math.sin(lean) + y * math.cos(lean)])
        return (turned + middle - box[:2]) / zoom

    draw_eyes(sprite, name, [on_sprite(point) for point in features[0]], stance["eyes"])
    if features[1]:
        draw_nose(sprite, name, on_sprite(features[1]))
    if name == "laku":
        stamp(sprite, 22, 42, ["r r", "rrr", " r "], {"r": REDS[1]})
    return sprite


def without_head(photo, bottom):
    """Clear everything above a line, so a turning head has no copy behind it."""
    body = photo.copy()
    body.paste((0, 0, 0, 0), (0, 0, photo.width, bottom))
    return body


@lru_cache(None)
def whole_photo(name, moment):
    """One complete dog, recoloured, with the tail as a separate part and room around the edges."""
    if (name, moment) == ("logan", "guard"):
        photo = logan_on_watch()
    elif (name, moment) == ("navi", "guard"):
        photo = shorten_below(load_cutout("navi_profile", trim=3), 700, 0.6, 370, 515)
        photo = recolour(photo, NAVI_COAT, gamma=0.62, even_light=0.5, accents=[((600, 270, 690, 330), PINK_HUES, 1.25)])
        photo = draw_harness(photo, [(372, 352), (352, 440), (318, 520), (345, 590), (440, 622), (540, 600), (606, 540),
                                     (612, 440), (585, 395), (500, 405)], [(400, 540), (440, 540), (466, 540), (506, 540)])
    elif (name, moment) == ("navi", "look"):
        photo = recolour(load_cutout("navi_front", trim=2), NAVI_COAT, gamma=0.62, even_light=0.4)
        photo = draw_harness(photo, [(118, 225), (160, 250), (215, 262), (262, 245), (306, 215), (312, 300), (280, 335),
                                     (212, 350), (150, 338), (112, 300)], [(164, 296), (196, 296), (212, 296), (244, 296)])
        ImageDraw.Draw(photo).ellipse((166, 176, 206, 224), fill=(*rgb(PINKS[1]), 255))
    elif (name, moment) == ("logan", "behind"):
        photo = logan_from_behind()
    elif (name, moment) == ("navi", "behind"):
        photo = recolour(load_cutout("navi_behind", trim=4), NAVI_COAT, gamma=1.5, even_light=0.5)
        photo = draw_harness(photo, [(212, 292), (300, 268), (400, 285), (440, 312), (484, 400), (476, 470), (380, 486),
                                     (250, 476), (128, 440), (112, 392)], [])
    else:
        photo = laku_turned_to_us()
    if not WHOLE[name, moment]["tail"]:
        return photo, Image.new("RGBA", photo.size)
    outline, _ = WHOLE[name, moment]["tail"]
    tail = cut_part(photo, outline)
    clear = Image.new("L", photo.size, 255)
    ImageDraw.Draw(clear).polygon(outline, fill=0)
    photo.putalpha(ImageChops.multiply(photo.getchannel("A"), clear))
    return photo, tail


def logan_on_watch():
    photo = load_cutout("logan_guard", trim=2)
    # the harness is hidden under copies of the fur next to it
    photo = cover(photo, [(1050, 480), (1000, 365), (900, 325), (745, 335), (715, 415), (830, 420), (960, 425), (1030, 490)],
                  (0, 95))
    photo = cover(photo, [(870, 690), (860, 790), (810, 785), (700, 725), (720, 620), (790, 630)], (-30, -120))
    photo = cover(photo, [(740, 735), (570, 610), (590, 510), (640, 540), (760, 640)], (-10, 125))
    # the buckle stuck out behind the back
    ImageDraw.Draw(photo).polygon([(728, 392), (540, 392), (480, 690), (514, 690), (548, 640), (590, 582), (660, 495)], fill=(0, 0, 0, 0))
    photo = recolour(photo, LOGAN_COAT, gamma=1.0, darkest=1, even_light=0.35)
    silhouette = photo.getchannel("A")
    ImageDraw.Draw(photo).line([(1050, 278), (960, 262), (840, 222)], fill=(*rgb(HARNESS_BLACK), 255), width=24)
    photo.putalpha(silhouette)
    return photo


def logan_from_behind():
    """A head seen from the back on a seated body; his collar lies over the seam."""
    body = load_cutout("logan_behind", trim=4)
    ImageDraw.Draw(body).polygon([(1016, 420), (1119, 420), (1119, 690), (1044, 690), (1032, 600)], fill=(0, 0, 0, 0))
    edges = body.getchannel("A")
    # the chain, a dark patch and a dark paw are hidden under fur
    body = cover(body, [(590, 430), (600, 365), (760, 360), (900, 385), (1050, 490), (1050, 640), (990, 580), (890, 470), (760, 425)],
                 (0, 120))
    body = cover(body, [(590, 490), (690, 480), (730, 540), (690, 600), (590, 590)], (150, 20))
    body = cover(body, [(905, 1470), (985, 1470), (985, 1560), (930, 1560)], (-60, -90))
    body.putalpha(edges)
    body = recolour(soften(body, 20), LOGAN_COAT[2:], gamma=0.72, darkest=1, even_light=0.7)
    head = load_cutout("logan_behind_head", trim=4)
    # dark hollow behind the ear
    head = cover(head, [(470, 190), (560, 170), (600, 230), (618, 330), (625, 470), (560, 480), (510, 400), (480, 300)], (-150, 0))
    head = recolour(soften(head, 11), LOGAN_COAT[2:], gamma=1.25, darkest=1, even_light=0.7)
    for ear in ([(200, 170), (245, 230), (240, 330), (195, 410), (140, 410), (120, 310)],
                [(600, 185), (660, 200), (715, 320), (680, 410), (625, 400), (605, 300)]):
        head = shade(head, ear, 0.86, 6)
    head = cut_part(head, [(60, 60), (760, 60), (760, 440), (650, 500), (440, 515), (250, 545), (60, 470)], 10)
    dog = Image.new("RGBA", (body.width, body.height + 120))
    dog.paste(body, (0, 120))
    place(dog, head, (446, 500), (800, 512), 0, 0.96)
    silhouette = dog.getchannel("A")
    ImageDraw.Draw(dog).line([(590, 552), (680, 528), (800, 516), (910, 522), (1010, 548)], fill=(*rgb(HARNESS_BLACK), 255),
                             width=32, joint="curve")
    dog.putalpha(silhouette)
    # a labrador is a little stouter
    return dog.resize((1190, dog.height), Image.LANCZOS)


def soften(photo, amount):
    """A labrador has short fur, so single strands are smoothed away."""
    smooth = photo.convert("RGB").filter(ImageFilter.GaussianBlur(amount)).convert("RGBA")
    smooth.putalpha(photo.getchannel("A"))
    return smooth


def laku_turned_to_us():
    """A turned body with Laku's own face; his ruff fades into the fur of the chest."""
    body = load_cutout("laku_turned", trim=5)
    ImageDraw.Draw(body).polygon([(540, 0), (879, 0), (879, 345), (800, 345), (790, 250), (700, 190), (610, 150), (600, 112), (540, 104)],
                                 fill=(0, 0, 0, 0))
    body = recolour(body, LAKU_COAT[2:], gamma=0.95, even_light=0.6)
    ruff = cut_part(laku_shaggy(), [(-20, -20), (148, -20), (148, 108), (138, 140), (120, 174), (90, 188), (52, 178),
                                    (24, 150), (-10, 110)], 7)
    place(body, ruff, (82, 122), (720, 205), 0, 1.87)
    return body


def draw_harness(photo, outline, label):
    """A dark vest that lets the shape of the fur shine through, with a light edge and tiny letters."""
    cloth, mask = Image.new("RGBA", photo.size, (*rgb(HARNESS_BLACK), 255)), Image.new("L", photo.size)
    ImageDraw.Draw(mask).polygon(outline, fill=205)
    cloth.putalpha(ImageChops.multiply(photo.getchannel("A"), mask))
    silhouette = photo.getchannel("A")
    photo.alpha_composite(cloth)
    pen = ImageDraw.Draw(photo)
    pen.line([*outline, outline[0]], fill=(*rgb(HARNESS_TRIM), 255), width=9, joint="curve")
    for index, (x, y) in enumerate(label):
        pen.rectangle((x, y, x + (24 if index % 2 == 0 else 11), y + 22), fill=(*rgb(WHITE), 255))
    photo.putalpha(silhouette)
    return photo


@lru_cache(None)
def still_box(name, moment, margin):
    """Edges of the dog at rest, so the frame stays in place while the tail moves."""
    photo, tail = whole_photo(name, moment)
    return tuple(edge + margin for edge in Image.alpha_composite(tail, photo).getbbox())


def draw_whole(name, moment, stance):
    """A pose from one complete photo: the neck bends, the tail wags and the eyes blink."""
    shape, margin = WHOLE[name, moment], 80
    photo, tail = whole_photo(name, moment)
    zoom, drop = shape["zoom"], shape["zoom"] if stance["head"][1] else 0
    picture = Image.new("RGBA", (photo.width + 2 * margin, photo.height + 2 * margin))
    if shape["tail"]:
        pivot = np.array(shape["tail"][1])
        place(picture, tail, tuple(pivot), tuple(pivot + margin), stance["tail"] * shape.get("wag", 1))
    picture.alpha_composite(photo, (margin, margin))
    neck = np.array(shape["neck"]) + margin
    left, _, right, bottom = still_box(name, moment, margin)
    picture = bend_neck(picture, tuple(neck), shape["chin"] + margin, stance["tilt"], drop)
    size = shape["size"]
    corner = np.array([(left + right - size[0] * zoom) // 2, bottom - shape["ground"] * zoom])
    frame = picture.crop((*corner, *(corner + np.array(size) * zoom)))
    sprite = pixelate(frame, size, SIDE_PALETTES[name], OUTLINES[name])

    def on_sprite(point):
        return (turned_by(np.add(point, margin) - neck, stance["tilt"]) + neck + (0, drop) - corner) / zoom

    draw_eyes(sprite, name, [on_sprite(point) for point in shape["eyes"]], stance["eyes"])
    if "label" in shape:
        stamp(sprite, *((np.add(shape["label"], margin) - corner) / zoom), SECURITY_LETTERS, {"#": WHITE})
    if "tag" in shape:
        stamp(sprite, *((np.add(shape["tag"], margin) - corner) / zoom), ["r r", "rrr", " r "], {"r": REDS[1]})
    if shape["nose"]:
        draw_nose(sprite, name, on_sprite(shape["nose"]))
    return sprite


def draw_guarding(name, stance):
    return draw_whole(name, "guard", stance)


def draw_guarding_from_behind(name, stance):
    return draw_whole(name, "behind", stance)


def draw_looking(name, stance):
    return draw_whole(name, "look", stance)


def draw_portrait(name, eyes="open", outfit=None):
    if name == "logan":
        photo, box, palette = logan_sitting(), (380, 400, 790, 836), LOGAN_COAT + PINKS
        eye_points, nose = [(508, 512), (633, 513)], None
    elif name == "navi":
        photo, box, palette = navi_face(), (520, 60, 900, 580), NAVI_COAT + REDS + PINKS
        eye_points, nose = HEADS["navi"]["eyes"], HEADS["navi"]["nose"]
    elif outfit == "bow tie":
        photo = recolour(load_cutout("laku_groomed"), LAKU_COAT, gamma=1.0,
                         accents=[((450, 500, 700, 690), BLUE_HUES, 1.0)])
        box, palette = (325, 90, 735, 680), LAKU_COAT + BLUES
        eye_points, nose = [(486, 334), (640, 332)], (573, 392)
    else:
        photo, box, palette = laku_shaggy(), (0, 5, 160, 225), LAKU_COAT + REDS
        eye_points, nose = HEADS["laku"]["eyes"], HEADS["laku"]["nose"]
    zoom = (box[2] - box[0]) / 64
    size = (64, round((box[3] - box[1]) / zoom))
    sprite = pixelate(photo.crop(box), size, palette, OUTLINES[name])
    draw_eyes(sprite, name, [((x - box[0]) / zoom, (y - box[1]) / zoom) for x, y in eye_points], eyes, large=True)
    if nose:
        draw_nose(sprite, name, ((nose[0] - box[0]) / zoom, (nose[1] - box[1]) / zoom), large=True)
    if name == "navi" and outfit is None:
        draw_harness_front(sprite)
    if name == "laku" and outfit is None:
        stamp(sprite, 37, 74, [" ggg ", "rr rr", "rrrrr", "rrrrr", " rrr ", "  r  "], {"g": "#b9b9c4", "r": REDS[1]})
    return sprite


def draw_harness_front(sprite):
    pen = ImageDraw.Draw(sprite)
    pen.polygon([(13, 69), (49, 69), (51, 87), (11, 87)], fill=rgb(HARNESS_TRIM))
    pen.polygon([(15, 69), (47, 69), (49, 85), (13, 85)], fill=rgb(HARNESS_BLACK))
    stamp(sprite, 17, 75, SECURITY_LETTERS, {"#": WHITE})


# ---------- animations ----------

# sprite pixels a walking dog moves forward per frame
WALK_STEPS = {"laku": 2, "logan": 4}


def walk_cycle(name, step=None, **extra):
    """Eight frames. Paws land one at a time: back, front, other back, other front.

    A paw on the ground moves back the same number of sprite pixels every frame, so it does not slide.
    """
    rig, frames = RIGS[name], []
    zoom, step, on_ground = rig["zoom"], step or WALK_STEPS[name], 5
    for frame in range(8):
        dip = zoom if frame % 4 == 1 else 0
        legs = []
        for (part, _, _), landing in zip(rig["legs"], (4, 6, 0, 2)):
            _, root, knee, ankle, paw = rig["parts"][part]
            # knees fold the lower leg back, elbows bring it forward while the paw hangs
            folds = (30, 14) if part.startswith("back") else (-16, 58)
            moment, reach = (frame - landing) % 8, on_ground / 2 * step * zoom
            if moment < on_ground:
                forward, fold, height = reach - moment * step * zoom, 0, 0
            else:
                forward = -reach + 2 * reach * (0.2, 0.55, 0.9)[moment - on_ground]
                fold, height = ((0.7, 1.5), (1, 3), (0.45, 2.5))[moment - on_ground]
            bends = [fold * full for full in folds]
            middle = (knee[0] + paw[0]) / 2 - root[0]

            def paw_offset(angle):
                return (turned_by(np.subtract(knee, root), angle) + turned_by(np.subtract(ankle, knee), angle + bends[0])
                        + turned_by(np.subtract(paw, ankle), angle + sum(bends)))

            angle = 0
            for _ in range(6):
                across, down = paw_offset(angle)
                angle += math.degrees((across - middle - forward) / down)
            lift = paw[1] - root[1] - paw_offset(angle)[1] - height * zoom - dip
            legs.append((angle, lift, bends))
        frames.append(pose(legs=legs, body=(0, dip), head=(0, zoom if frame % 4 in (2, 3) else 0),
                           tail=math.sin(math.pi * frame / 4) * 7, **extra))
    return frames


def trot_cycle(swing=17, lift=20):
    """Eight frames of stiff little legs swinging in diagonal pairs."""
    frames = []
    for frame in range(8):
        turns = [2 * math.pi * (frame + start) / 8 for start in (0, 4, 4, 0)]
        legs = [(swing * math.cos(turn), min(0, math.sin(turn)) * lift) for turn in turns]
        frames.append(pose(legs=legs, body=(0, -6 if frame % 4 in (2, 3) else 0), head=(0, 6 if frame % 4 in (0, 1) else 0),
                           tail=math.sin(math.pi * frame / 2) * 9))
    return frames


def idle_cycle(tail_swing, **extra):
    return [pose(**extra), pose(tail=tail_swing, head=(0, 8), **extra),
            pose(head=(0, 8), eyes="closed", **extra), pose(tail=-tail_swing, **extra)]


RUN = [pose(legs=[(38, -14), (-42, -22), (30, -10), (-34, -16)], body=(0, -26), pitch=3, tail=-22, head=(16, -4)),
       pose(legs=[(14, -26), (-14, 0), (4, -30), (-22, 0)], body=(0, -10), pitch=-3, tail=-12, head=(12, 8)),
       pose(legs=[(-34, -4), (28, -16), (-26, 0), (36, -10)], body=(0, -8), pitch=-2, tail=-4, head=(0, 8)),
       pose(legs=[(-4, 0), (6, -34), (8, 0), (-8, -38)], body=(0, -16), pitch=6, tail=-16, head=(4, -8))]
JUMP = [pose(legs=[(18, 0), (-20, -30), (12, 0), (-30, -34)], body=(0, -26), pitch=12, tail=-8),
        pose(legs=[(42, -24), (-46, -30), (34, -20), (-40, -26)], body=(0, -36), pitch=4, tail=-26, head=(10, -8)),
        pose(legs=[(30, -36), (-22, -4), (36, -30), (-12, 0)], body=(0, -20), pitch=-9, tail=14, head=(4, 10))]
LEAP_LICK = [{**leap, "mouth": mouth, "tilt": -12} for leap, mouth in zip(JUMP, ("lick low", "lick high", "lick low"))]
HOP = [pose(legs=[(12, 0), (-12, -14), (8, 0), (-18, -16)], body=(0, -10), pitch=6, tail=-6),
       pose(legs=[(16, -16), (-26, -18), (12, -12), (-22, -16)], body=(0, -16), pitch=2, tail=-12, head=(4, -4)),
       pose(legs=[(4, -18), (-14, -2), (6, -16), (-8, 0)], body=(4, -10), pitch=-4, tail=4, head=(2, 6))]
DIG = [pose(legs=[(0, 0), (-34, -10), (0, 0), (18, -14)], body=(0, 8), pitch=-9, head=(6, 76), tail=12, tilt=14),
       pose(legs=[(0, 0), (-6, -20), (0, 0), (-10, -18)], body=(0, 4), pitch=-8, head=(6, 66), tail=-12, tilt=14),
       pose(legs=[(0, 0), (18, -14), (0, 0), (-34, -10)], body=(0, 8), pitch=-9, head=(6, 76), tail=12, tilt=14),
       pose(legs=[(0, 0), (-10, -18), (0, 0), (-6, -20)], body=(0, 4), pitch=-8, head=(6, 66), tail=-12, tilt=14)]
BARK = [pose(head=(-10, 8)), pose(head=(12, -14), mouth="bark", tilt=-6, body=(6, -4), tail=10),
        pose(head=(8, -8), mouth="bark", tilt=-3, tail=-6), pose()]
LICK = [pose(head=(6, -8), mouth="lick low", tilt=-4), pose(head=(10, -16), mouth="lick high", tilt=-9, tail=12),
        pose(head=(6, -8), mouth="lick low", tilt=-4), pose(eyes="closed", tail=-12)]
PAW = [pose(posture="sit", paw=lift, tilt=tilt, tail=tail) for lift, tilt, tail in
       ((22, 0, 0), (52, -3, 10), (74, -5, 16), (64, -5, 0), (74, -5, -16), (64, -5, 0), (46, -3, 10), (18, 0, 0))]
SPEAK = [pose(posture="sit", mouth="bark" if is_open else "own", tilt=-15 if is_open else -11, tail=tail) for is_open, tail in
         ((1, 0), (0, 4), (0, 8), (1, 12), (1, 8), (1, 4), (1, 0), (0, -4), (1, -8), (0, -12), (0, -8), (1, -4), (1, 0), (1, 4), (1, 8), (0, 4))]
SNIFF = [pose(head=(across, 196 + down), tilt=24, tail=tail, posture="head down") for across, down, tail in
         ((36, 0, 0), (43, 7, 6), (36, 7, 0), (29, 0, -6))]
SLEEP = [pose(posture="lie", head=(0, breath), eyes="closed") for breath in (0, 8, 8, 0)]
SITTING = [pose(), pose(head=(0, 8)), pose(head=(0, 8), eyes="closed"), pose(), pose(tilt=7), pose(tilt=7, head=(0, 6)),
           pose(tilt=7), pose()]
GUARDING = [pose(), pose(tail=6), pose(tilt=-6), pose(tilt=-6, tail=6), pose(), pose(eyes="closed"),
            pose(tilt=5), pose(tilt=5)]

CAIRN_PORTRAITS = {"portrait": {}, "portrait-blink": {"eyes": "closed"}, "portrait-bowtie": {"outfit": "bow tie"}}

# animation: (drawing function, poses, milliseconds per frame)
CAST = {
    "laku": {"portraits": CAIRN_PORTRAITS, "animations": {
        "idle": (draw_side, idle_cycle(5), 320), "walk": (draw_side, walk_cycle("laku"), 120),
        "trot": (draw_side, walk_cycle("laku", step=4), 60), "hop": (draw_side, HOP, 160),
        "bark": (draw_side, BARK, 140), "sniff": (draw_side, SNIFF, 170), "sleep": (draw_resting, SLEEP, 420),
        "sit": (draw_resting, idle_cycle(8, posture="sit"), 420),
        "look-at-you": (draw_looking, idle_cycle(5), 320),
        "sit-looking-at-you": (draw_sitting, SITTING, 300)}},
    "navi": {"portraits": CAIRN_PORTRAITS, "animations": {
        "idle": (draw_side, idle_cycle(12), 180), "trot": (draw_side, trot_cycle(), 60), "run": (draw_side, RUN, 80), "jump": (draw_side, JUMP, 160),
        "dig": (draw_side, DIG, 80), "bark": (draw_side, BARK, 50), "lick": (draw_side, LICK, 130),
        "sit": (draw_resting, idle_cycle(16, posture="sit"), 220),
        "look-at-you": (draw_looking, idle_cycle(12), 180), "paw": (draw_resting, PAW, 130), "speak": (draw_resting, SPEAK, 50), "leap-lick": (draw_side, LEAP_LICK, 160),
        "sit-looking-at-you": (draw_sitting, SITTING, 180), "guard": (draw_guarding, GUARDING, 220), "guard-from-behind": (draw_guarding_from_behind, GUARDING, 220)}},
    "logan": {"portraits": {"portrait": {}, "portrait-blink": {"eyes": "closed"}}, "animations": {
        "idle": (draw_side, idle_cycle(14), 260), "walk": (draw_side, walk_cycle("logan"), 110),
        "sit-looking-at-you": (draw_sitting, SITTING, 260), "guard": (draw_guarding, GUARDING, 300), "guard-from-behind": (draw_guarding_from_behind, GUARDING, 300)}},
}
