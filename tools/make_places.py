"""Draws the yard, the house, the street, the groomer and the forest, and everybody there. Names as arguments draw only those pictures."""
import math
import random
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import partial

from PIL import Image, ImageDraw, ImageOps

import make_street
from make_room import ART, KITCHEN_DOOR, PINE, RED_TILE, STEEL, WHITE, box, draw_wood
from make_street import BODY, OUTLINE, Figure, shrink

HEIGHT, FLOOR = 400, 352
PLACES = ART / "places"
RED_WOOD = ["#5f1f1a", "#7d2b23", "#9c3a2e", "#b54a3a", "#c9604c"]
LEAVES = ["#8a5a1c", "#b9851e", "#d9a520", "#f0c93f", "#c7672a", "#a8431f"]
GRASS = ["#5c6e35", "#6f8240", "#82964c", "#96a95c"]
dice = random.Random(23)


def new_picture(width, height=HEIGHT, colour=(0, 0, 0, 0)):
    picture = Image.new("RGBA", (width, height), colour)
    return picture, ImageDraw.Draw(picture)


def scatter(pen, area, colours, amount, size=(1, 3)):
    left, top, right, bottom = area
    for _ in range(amount):
        column, row = dice.randrange(left, right), dice.randrange(top, bottom)
        pen.line((column, row, column + dice.randrange(*size), row), fill=dice.choice(colours))


def draw_blob(pen, middle, base, half, height, shades, amount, size=(5, 11)):
    """A round heap of leaves, dark below and light on top."""
    for index in range(amount):
        turn, reach = dice.random() * math.pi, dice.random() ** 0.5
        across = middle + math.cos(turn) * half * reach
        down = base - math.sin(turn) * height * reach
        grain = dice.randrange(*size)
        shade = shades[min(len(shades) - 1, index * len(shades) // amount)]
        pen.ellipse((across - grain / 2, down - grain / 2, across + grain / 2, down + grain / 2), fill=shade)


def draw_plank_wall(pen, left, right, top, bottom, shades=RED_WOOD, width=16):
    pen.rectangle((left, top, right, bottom), fill=shades[2])
    for edge in range(left, right, width):
        pen.rectangle((edge, top, min(right, edge + width - 1), bottom), fill=dice.choice(shades[2:4]))
        pen.line((edge, top, edge, bottom), fill=shades[0])
        pen.line((edge + 1, top, edge + 1, bottom), fill=shades[4])
        for _ in range((bottom - top) // 50):
            row = dice.randrange(top, bottom)
            pen.line((edge + dice.randrange(4, width - 2), row, edge + dice.randrange(4, width - 2), min(bottom, row + dice.randrange(6, 20))), fill=shades[1])


def draw_door(pen, left, top, right, bottom, colour, light, dark, has_glass=True):
    pen.rectangle((left - 7, top - 7, right + 7, bottom), fill=WHITE[3], outline=WHITE[0])
    pen.rectangle((left, top, right, bottom), fill=colour, outline=dark)
    middle = (top + bottom) // 2
    for first, last in (((top + 10), middle - 8), (middle + 8, bottom - 10)):
        pen.rectangle((left + 9, first, right - 9, last), fill=light, outline=dark)
    if has_glass:
        pen.rectangle((left + 12, top + 14, right - 12, middle - 12), fill="#8fb4c4", outline=dark)
        pen.polygon([(left + 14, top + 16), (left + 28, top + 16), (left + 14, top + 50)], fill="#c4dde4")
    pen.ellipse((right - 9, middle - 3, right - 3, middle + 3), fill="#f2c230", outline=dark)


# ---------- the yard ----------

def draw_yard_far():
    width = 1700
    picture, pen = new_picture(width, colour="#c6dcdf")
    for row in range(0, 260):
        pen.line((0, row, width, row), fill=("#9cc3d4", "#a9cbd8", "#b6d3dc", "#c6dcdf", "#d5e4e1")[min(4, row // 48)])
    for left, top in ((90, 60), (420, 34), (700, 84), (1010, 44), (1370, 70), (1580, 30)):
        for shift, size in ((0, 24), (24, 38), (58, 26)):
            pen.ellipse((left + shift, top - size // 2, left + shift + size * 2, top + size // 2), fill="#eef3ef")
    for index in range(5200):
        left = dice.randrange(-20, width)
        crown = abs(((left + 60) % 210) - 105) * 0.75
        row, size = round(262 - dice.random() * (150 - crown)), dice.randrange(8, 20)
        pen.ellipse((left, row, left + size, row + size), fill=["#7c5c22", "#a87a1f", "#cf9c22", "#e5bd3f"][min(3, index // 1300)])
    for left in (300, 1120):
        pen.rectangle((left, 170, left + 130, 280), fill="#d9b45a", outline="#7a5a26")
        pen.polygon([(left - 14, 174), (left + 30, 122), (left + 100, 122), (left + 144, 174)], fill="#5a4a55", outline="#33293a")
        for window in (left + 20, left + 78):
            pen.rectangle((window, 192, window + 30, 226), fill="#fbf6e6", outline="#7a5a26")
            pen.rectangle((window + 3, 195, window + 27, 223), fill="#8fb4c4")
            pen.line((window + 15, 195, window + 15, 223), fill="#fbf6e6", width=2)
    pen.rectangle((0, 262, width, HEIGHT), fill="#7f9150")
    return picture


def draw_birch(pen, middle, half, base):
    pen.rectangle((middle - half, 0, middle + half, base), fill="#e9e6dc", outline="#8c8a80")
    pen.rectangle((middle + half // 3, 0, middle + half - 1, base), fill="#cfcbbd")
    for _ in range(26):
        row, reach = dice.randrange(0, base - 8), dice.randrange(3, half * 2 - 2)
        start = middle - half + (0 if dice.random() < 0.5 else half * 2 - reach)
        pen.rectangle((start, row, start + reach, row + dice.randrange(1, 4)), fill="#3a3832")
    pen.polygon([(middle - half - 7, base + 4), (middle - half, base - 22), (middle + half, base - 22), (middle + half + 7, base + 4)], fill="#5d584c")


def draw_yard():
    width = 2700
    picture, pen = new_picture(width)
    pen.rectangle((0, 318, width, HEIGHT), fill=GRASS[1])
    pen.rectangle((0, 358, width, HEIGHT), fill=GRASS[0])
    scatter(pen, (0, 319, width, 358), [GRASS[2], GRASS[3], GRASS[0]], 2600)
    scatter(pen, (0, 358, width, HEIGHT), ["#4e5f2c", GRASS[1]], 1500)
    # picket fence at the back
    for row in (236, 288):
        pen.rectangle((300, row, 1980, row + 9), fill="#d8d4c8", outline="#8f8b80")
    for left in range(306, 1976, 19):
        pen.polygon([(left, 318), (left, 218), (left + 6, 210), (left + 12, 218), (left + 12, 318)], fill="#eeebe0", outline="#8f8b80")
        pen.line((left + 10, 220, left + 10, 316), fill="#cbc7b9")
    for middle, half in ((585, 12), (1130, 15), (1700, 13), (2170, 14), (2480, 12)):
        draw_birch(pen, middle, half, 326)
    # the wild side has bushes instead of a fence
    for middle, half, height in ((2110, 90, 100), (2290, 110, 120), (2420, 80, 90), (2560, 120, 135), (2690, 90, 110)):
        draw_blob(pen, middle, 326, half, height, ["#33462a", "#456035", "#5b7a42", "#74934f"], 420, (7, 16))
    draw_house_corner(pen)
    draw_garden_things(pen)
    draw_hedge(pen)
    scatter(pen, (320, 326, width, 398), LEAVES, 900, (2, 5))
    # the house is at the right end
    return ImageOps.mirror(picture)


def draw_garden_door(pen, left, top, right, bottom):
    """The white glass door of the kitchen, seen from the yard."""
    middle, sill = (left + right) // 2, bottom - 112
    pen.rectangle((left - 7, top - 7, right + 7, bottom), fill=PINE[2], outline=PINE[0])
    box(pen, left, top, right, bottom, WHITE[2:5], WHITE[0])
    pen.rectangle((left + 14, top + 12, right - 14, sill), fill="#a9c3c9", outline=WHITE[0])
    for start in (left + 24, middle + 6):
        pen.polygon([(start, sill - 1), (start + 24, sill - 82), (start + 35, sill - 82), (start + 11, sill - 1)], fill="#c4dde4")
    pen.line((middle, top + 12, middle, sill), fill=WHITE[3], width=4)
    pen.rectangle((left + 14, sill - 88, right - 14, sill - 84), fill=WHITE[3], outline=WHITE[2])
    box(pen, left + 14, sill + 18, right - 14, bottom - 18, WHITE[1:4], WHITE[1])
    box(pen, left + 22, sill + 26, right - 22, bottom - 26, WHITE[2:5], WHITE[1])
    pen.rectangle((left + 4, sill - 32, left + 10, sill - 10), fill="#cfd4dc", outline="#4d535c")
    pen.rectangle((left + 6, sill - 26, left + 20, sill - 23), fill="#aeb6c2", outline="#4d535c")


def draw_house_corner(pen):
    draw_plank_wall(pen, 0, 282, 0, 322)
    pen.rectangle((276, 0, 290, 326), fill=WHITE[4], outline=WHITE[0])
    pen.rectangle((0, 306, 282, 326), fill="#7d7a74", outline="#4c4a46")
    draw_garden_door(pen, 146, 44, 260, 330)
    box(pen, 12, 70, 112, 190, WHITE[2:5], WHITE[0])
    pen.rectangle((20, 78, 104, 182), fill="#f3d98a", outline=WHITE[0])
    pen.line((62, 78, 62, 182), fill=WHITE[4], width=4)
    # terrace boards
    pen.rectangle((0, 330, 330, 372), fill="#a57a52", outline="#5b3c22")
    for row in range(338, 372, 9):
        pen.line((0, row, 330, row), fill="#7d5735")
        pen.line((0, row + 1, 330, row + 1), fill="#bb9066")
    pen.rectangle((0, 372, 330, HEIGHT), fill="#5b3c22")
    pen.rectangle((324, 330, 332, HEIGHT), fill="#7d5735", outline="#5b3c22")


def draw_garden_things(pen):
    # stump
    pen.polygon([(908, 346), (914, 312), (966, 312), (974, 346)], fill="#7a5536", outline="#3e2816")
    pen.ellipse((912, 306, 968, 319), fill="#c79a63", outline="#3e2816")
    pen.ellipse((926, 309, 954, 316), outline="#8f6a3f")
    # bench
    for left in (1188, 1286):
        pen.rectangle((left, 290, left + 7, 346), fill="#4d535c", outline="#23292f")
    pen.rectangle((1176, 283, 1306, 292), fill="#b0713f", outline="#4d2f16")
    pen.line((1178, 285, 1304, 285), fill="#d39763")
    for left in (1192, 1284):
        pen.rectangle((left, 228, left + 6, 284), fill="#4d535c", outline="#23292f")
    for row in (232, 250):
        pen.rectangle((1180, row, 1302, row + 10), fill="#a5683a", outline="#4d2f16")
    # wood pile
    pen.rectangle((1470, 266, 1600, 346), fill="#4a2f1c")
    for row in range(5):
        for column in range(8):
            left, top = 1470 + column * 16 + row % 2 * 5, 330 - row * 16
            pen.ellipse((left, top, left + 16, top + 16), fill=dice.choice(["#c79a63", "#d6ad78", "#b98a55"]), outline="#4d2f16")
            pen.ellipse((left + 5, top + 5, left + 10, top + 10), outline="#8f6a3f")
    pen.rectangle((1462, 262, 1610, 268), fill="#6f747e", outline="#3a3e46")
    # wheelbarrow
    pen.polygon([(664, 284), (752, 284), (736, 322), (686, 322)], fill="#4c8a4f", outline="#23421f")
    pen.line((752, 288, 790, 280), fill="#8f6a3f", width=5)
    pen.line((700, 322, 694, 345), fill="#3a4048", width=4)
    pen.ellipse((728, 318, 758, 348), fill="#2b2b30", outline="#121216")
    pen.ellipse((738, 328, 748, 338), fill="#a9b0bc")
    pen.line((668, 288, 748, 288), fill="#6fae6c", width=2)
    # stone wall on the wild side
    for left, top in ((2404, 300), (2436, 298), (2470, 302), (2412, 322), (2446, 320), (2478, 323)):
        pen.rounded_rectangle((left, top, left + 34, top + 24), 6, fill=dice.choice(["#9a978f", "#aaa79e", "#8b8880"]), outline="#4c4a46")
    # mud
    pen.ellipse((2120, 338, 2440, 372), fill="#4a3020")
    pen.ellipse((2196, 342, 2344, 366), fill="#5d3e29")
    for left, top in ((2214, 350), (2260, 346), (2304, 356)):
        pen.ellipse((left, top, left + 26, top + 6), fill="#7a5539")


def draw_hedge(pen):
    """A thick hedge between the gardens. Its hole is a picture of its own."""
    for index in range(2300):
        left, row, size = dice.randrange(1976, 2062), dice.randrange(-6, 342), dice.randrange(6, 13)
        pen.ellipse((left, row, left + size, row + size), fill=["#24391f", "#2f4a28", "#3d5e33", "#4f7540"][min(3, index // 575)])


def draw_hedge_hole():
    picture, pen = new_picture(100, 90)
    pen.rounded_rectangle((8, 14, 92, 110), 34, fill="#16210f")
    pen.rectangle((8, 76, 92, 90), fill=(0, 0, 0, 0))
    pen.ellipse((2, 66, 98, 88), fill="#4a3020")
    pen.ellipse((14, 69, 82, 82), fill="#5a3c28")
    for index in range(220):
        turn = math.pi + dice.random() * math.pi
        left, row, size = 50 + math.cos(turn) * 44, 48 + math.sin(turn) * 38, dice.randrange(5, 10)
        pen.ellipse((left - size / 2, row - size / 2, left + size / 2, row + size / 2), fill=dice.choice(["#24391f", "#2f4a28", "#3d5e33", "#4f7540"]))
    return picture


def draw_leaf_piles():
    """Columns: a pile, what is left of it, and the biggest pile of all."""
    picture, pen = new_picture(3 * 190, 110)
    draw_blob(pen, 95, 100, 62, 66, LEAVES, 520)
    for middle, amount, reach in ((95, 130, 42), (285, 150, 44)):
        for _ in range(amount):
            left, row = middle + max(-86, min(80, dice.gauss(0, reach))), 95 + dice.random() * 8
            pen.ellipse((left, row, left + 7, row + 5), fill=dice.choice(LEAVES))
    draw_blob(pen, 475, 101, 88, 98, LEAVES, 900, (6, 13))
    return picture


def draw_hedgehog():
    """Four steps, a curled ball, and asleep."""
    picture, pen = new_picture(6 * 40, 28)
    for frame in range(6):
        left = frame * 40
        if frame < 4:
            # far legs, near legs, and the soft belly between them
            swing = (-2, 0, 2, 0)[frame]
            for leg, step, colour in ((12, -swing, "#6e4e35"), (23, swing, "#6e4e35"), (9, swing, "#8a6546"), (20, -swing, "#8a6546")):
                pen.rectangle((left + leg + step, 20, left + leg + step + 3, 25 if step <= 0 else 24), fill=colour)
            pen.ellipse((left + 6, 9, left + 31, 23), fill="#a37c5a")
            pen.ellipse((left + 9, 17, left + 28, 23), fill="#c39a74")
        ball = (left + 6, 5, left + 30, 24) if frame < 4 else (left + 8, 3, left + 32, 26) if frame == 4 else (left + 6, 9, left + 32, 26)
        pen.pieslice(ball, 150, 30, fill="#5b4433") if frame < 4 else pen.ellipse(ball, fill="#5b4433")
        middle, height = (ball[0] + ball[2]) / 2, (ball[1] + ball[3]) / 2
        for spike in range(17 if frame < 4 else 26):
            turn = math.pi * (1.02 + spike / 17 * 0.98) if frame < 4 else math.tau * spike / 26
            reach = (ball[2] - ball[0]) / 2
            across, down = middle + math.cos(turn) * reach, height + math.sin(turn) * reach * 0.82
            pen.line((middle + math.cos(turn) * reach * 0.45, height + math.sin(turn) * reach * 0.4, across, down), fill="#c9b08e" if spike % 2 else "#3a2a20")
        if frame < 4:
            pen.polygon([(left + 26, 13), (left + 31, 14), (left + 37, 19), (left + 36, 22), (left + 26, 23)], fill="#d9b088")
            pen.ellipse((left + 25, 11, left + 29, 16), fill="#b98a66", outline="#5b4433")
            pen.rectangle((left + 36, 18, left + 38, 20), fill="#221a1a")
            pen.rectangle((left + 31, 16, left + 32, 17), fill="#221a1a")
        if frame == 5:
            pen.polygon([(left + 28, 19), (left + 37, 23), (left + 34, 26), (left + 27, 26)], fill="#d9b088")
            pen.line((left + 30, 22, left + 32, 22), fill="#221a1a")
    return picture


# ---------- the human with the towels ----------

HUMAN_WIDTH, HUMAN_HEIGHT = 130, 262


def draw_human(frame):
    figure = Figure()
    figure.image = Image.new("RGBA", (HUMAN_WIDTH * 4, HUMAN_HEIGHT * 4))
    figure.pen = ImageDraw.Draw(figure.image)
    figure.spot = lambda point: ((HUMAN_WIDTH / 2 - 6 + point[0]) * 4, (HUMAN_HEIGHT - 5 + point[1]) * 4)
    is_walking, moment = frame < 8, frame / 8 * math.tau
    look = {**BODY, "leg": 104, "leg_width": 26, "stride": 0.34 if is_walking else 0.02, "arm": 78, "arm_width": 16, "shoes": "#8a8f99"}
    trousers, stripe, shirt, shirt_dark = "#8fb4d9", "#6f94bd", "#f0e6cf", "#d8caa9"

    def draw_pyjama_leg(hip, step, colour, line):
        thigh = math.sin(step) * look["stride"]
        bend = max(0.0, math.cos(step)) * look["stride"] * 1.3 if is_walking else 0
        knee = hip[0] + math.sin(thigh) * 52, hip[1] + math.cos(thigh) * 52
        ankle = knee[0] + math.sin(thigh - bend) * 46, knee[1] + math.cos(thigh - bend) * 46
        figure.limb([hip, knee, ankle], look["leg_width"], colour)
        for shift in (-6, 1, 8):
            figure.limb([(hip[0] + shift, hip[1]), (knee[0] + shift, knee[1]), (ankle[0] + shift, ankle[1] - 4)], 2, line)
        figure.oval(ankle[0] - 11, ankle[1] - 4, ankle[0] + 22, ankle[1] + 11, look["shoes"])
        figure.oval(ankle[0] + 8, ankle[1] - 5, ankle[0] + 18, ankle[1] + 5, "#fbf1f1")
        figure.shape([(ankle[0] - 11, ankle[1] + 7), (ankle[0] + 22, ankle[1] + 7), (ankle[0] + 21, ankle[1] + 11), (ankle[0] - 10, ankle[1] + 11)], "#5d626c")

    draw_pyjama_leg((4, -106), moment + math.pi, stripe, "#5a7ea8")
    draw_pyjama_leg((-4, -106), moment, trousers, stripe)
    figure.shape([(-18, -197), (13, -197), (25, -178), (28, -140), (27, -96), (-27, -96), (-28, -140), (-25, -178)], shirt)
    figure.shape([(-18, -197), (-9, -197), (-14, -96), (-27, -96), (-28, -140), (-25, -178)], shirt_dark)
    is_reaching = frame == 9
    draw_tomi_head(figure, FAMILY["tomi"], False)
    # the towels hide the face
    colours = ["#fbf6e6", "#e98f8f", "#8fc7c0", "#f2c96a", "#fbf6e6"]
    lift = 74 if is_reaching else 0
    if is_reaching:
        figure.shape([(6, -150), (56, -140), (60, -60), (2, -66)], "#fbf6e6")
        figure.shape([(6, -150), (14, -149), (11, -66), (2, -66)], "#d9d2bd")
        for row in (-84, -76):
            figure.limb([(4, row), (58, row + 7)], 3, "#8fc7c0")
        figure.limb([(-6, -186), (18, -160), (38, -146)], look["arm_width"], shirt)
        figure.oval(32, -152, 48, -136, "#f0c49c")
    else:
        for index, colour in enumerate(colours):
            top = -160 - index * 15
            figure.shape([(6, top), (54, top), (54, top - 13), (6, top - 13)], colour)
            figure.oval(46, top - 13, 59, top, colour)
            figure.limb([(8, top - 1), (52, top - 1)], 1.5, "#b9ad92")
        figure.limb([(-8, -184), (-2, -154), (30, -152)], look["arm_width"], shirt)
        figure.oval(28, -160, 44, -144, "#f0c49c")
    return shrink(figure.image)


def draw_human_strip():
    strip = Image.new("RGBA", (HUMAN_WIDTH * 10, HUMAN_HEIGHT))
    for frame in range(10):
        strip.paste(draw_human(frame), (frame * HUMAN_WIDTH, 0))
    return strip


# ---------- the family ----------

FAMILY = {
    "tomi": {"size": 1.0, "hair": "#35251d", "hair_light": "#5b4334", "beard": "#96603c", "beard_dark": "#7a4a2d", "cap": "#2d3c7c", "cap_light": "#4a5ca6", "cap_dark": "#1f2a5a", "top": "#2a2930", "top_dark": "#1e1d23", "legs": "#3d5478", "legs_dark": "#2f4160", "shoes": "#d9dbe0", "skin": "#f3c9a6", "skin_dark": "#dca47f"},
    "viivi": {"size": 0.93, "hair": "#e6c36c", "hair_light": "#f8e3a0", "roots": "#b48c48", "top": "#4b4a52", "top_dark": "#39383f", "legs": "#26242c", "legs_dark": "#1c1a21", "shoes": "#f0e6cf", "skin": "#f7d3b8", "skin_dark": "#e2ab88"},
    "zhanna": {"size": 0.9, "hair": "#1f1a20", "hair_light": "#463a44", "top": "#8fb2ea", "top_dark": "#7093cf", "legs": "#2b3252", "legs_dark": "#20263f", "shoes": "#f6f3ee", "skin": "#f3cdaa", "skin_dark": "#dda982"},
}
SKIN, SKIN_DARK = "#f0c49c", "#dda77c"


def draw_tomi_head(figure, person, has_cap):
    skin, skin_dark = person["skin"], person["skin_dark"]
    figure.shape([(-8, -206), (11, -206), (12, -192), (-10, -192)], skin_dark)
    figure.oval(-15, -247, 20, -201, skin)
    figure.oval(-10, -228, 21, -197, skin)
    figure.shape([(18, -226), (24, -217), (18, -213)], skin)
    # a short beard and a small smile
    figure.shape([(-8, -223), (-4, -223), (-1, -211), (7, -205), (11, -210), (19, -211), (21, -205), (17, -197), (6, -194), (-5, -198), (-9, -209)], person["beard"])
    figure.shape([(-8, -214), (-5, -205), (5, -198), (16, -199), (16, -196), (6, -194), (-5, -198), (-9, -209)], person["beard_dark"])
    figure.limb([(7, -208), (10, -205), (14, -203.5), (18, -205.5)], 2, "#e09a8a")
    # glasses with a rim only on top
    figure.shape([(7, -229), (19, -229), (18, -221), (9, -221)], "#fdeedd")
    figure.oval(11.5, -228.5, 16, -222, "#33241f")
    figure.limb([(8, -228), (9, -221), (18, -221), (19, -228)], 1.2, "#8d97ad")
    figure.limb([(6, -230.5), (19, -230)], 2, "#1c2238")
    figure.limb([(6, -230), (-6, -227)], 2, "#1c2238")
    # hair, short on the sides
    figure.shape([(-17, -240), (-3, -240), (-4, -224), (-9, -221), (-11, -211), (-15, -213), (-18, -226)], person["hair"])
    figure.oval(-10, -229, -3, -215, skin_dark)
    if not has_cap:
        figure.limb([(8, -235.5), (17, -236)], 2.4, person["hair"])
        # swept up from the forehead
        figure.shape([(-18, -232), (-19, -244), (-11, -253), (2, -257), (16, -256), (24, -249), (20, -242), (10, -240), (-1, -238), (-5, -230)], person["hair"])
        for line in ([(-9, -246), (4, -251), (18, -250)], [(-3, -242), (8, -246), (19, -246)]):
            figure.limb(line, 1.8, person["hair_light"])
        return
    figure.shape([(-18, -233), (-19, -243), (-12, -253), (0, -257), (11, -255), (19, -247), (20, -236)], person["cap"])
    figure.shape([(-18, -233), (-19, -243), (-12, -253), (-6, -255), (-9, -244), (-8, -234)], person["cap_dark"])
    figure.limb([(2, -254), (10, -252), (15, -247)], 2, person["cap_light"])
    figure.shape([(8, -240), (22, -241), (37, -236), (38, -232), (24, -233), (8, -234)], person["cap_dark"])
    figure.limb([(12, -240), (23, -240), (36, -235.5)], 2, person["cap"])
    # a white paw on the front
    figure.oval(8, -247, 13.5, -242.5, "#fbf6e6")
    for across, down in ((6.5, -248), (10.7, -250.5), (15, -248)):
        figure.oval(across - 1.4, down - 1.4, across + 1.4, down + 1.4, "#fbf6e6")


def draw_curls(figure, person, curls):
    """Ringlets: every curl is a ball with a shaded rim, a bright rim and a dark middle."""
    shade = "#c89c48"
    for across, down, reach in curls:
        figure.oval(across - reach, down - reach, across + reach, down + reach, person["hair"])
    for across, down, reach in curls:
        # dark at the crown, where the hair grows out
        rim, light = (person["roots"], person["hair"]) if down < -242 else (shade, person["hair_light"])
        ring = [(across + math.cos(turn / 8 * math.tau) * reach * 0.72, down + math.sin(turn / 8 * math.tau) * reach * 0.72) for turn in range(9)]
        figure.limb(ring[0:4], 2, rim)
        figure.limb(ring[4:7], 2.4, light)
        figure.limb([(across - reach * 0.15, down + reach * 0.1), (across + reach * 0.2, down - reach * 0.05)], 2, rim)


def draw_face(figure, name, person, skin):
    if name == "tomi":
        return draw_tomi_head(figure, person, True)
    if name == "viivi":
        # a round young face, strong brows, green eyes and a small nose ring
        figure.oval(-14, -245, 19, -200, skin)
        figure.shape([(17, -225), (22, -218), (16, -215)], skin)
        figure.oval(7, -231, 14, -222, "#fbf6ee")
        figure.oval(9.5, -230.5, 14, -222.5, "#5f8a63")
        figure.oval(11, -228.5, 13.5, -224.5, OUTLINE)
        figure.limb([(5, -229), (8, -231.5), (14, -231)], 1.7, OUTLINE)
        figure.limb([(5, -234.5), (9, -237), (15, -237)], 2.3, "#5a3f2a")
        figure.oval(17.5, -215.5, 19.5, -213, "#d9a93f")
        figure.limb([(10, -208), (14, -207), (17, -209)], 2.4, "#cf6a73")
        return
    figure.oval(-15, -246, 19, -200, skin)
    # a soft round face behind black glasses
    figure.oval(-12, -231, 21, -198, skin)
    figure.shape([(18, -224), (23, -217), (17, -214)], skin)
    figure.oval(-9, -227, -2, -214, person["skin_dark"])
    figure.oval(-7, -215, -4, -212, "#f2c96a")
    figure.limb([(8, -236), (13, -237), (17, -235)], 1.6, person["hair"])
    figure.shape([(3, -234), (19, -231), (19, -222), (15, -218), (8, -218), (5, -222)], "#17131a")
    figure.shape([(6.5, -230.5), (16.5, -229), (16.5, -223), (14, -220.5), (9, -220.5), (7, -223)], "#fbe6d2")
    figure.oval(10, -229, 14.5, -222.5, "#2a1c1a")
    figure.limb([(4, -230), (-5, -226)], 2, "#17131a")
    figure.oval(3, -216, 11, -208, "#eeaa92")
    figure.limb([(9, -207), (13, -205), (17, -208)], 2, "#b9545a")


def draw_relative(name, frame):
    """Eight steps, standing, and a happy wave. Zhanna cooks in all of them but the last."""
    person, is_walking, is_waving = FAMILY[name], frame < 8, frame == 9
    figure = Figure()
    figure.image = Image.new("RGBA", (HUMAN_WIDTH * 4, HUMAN_HEIGHT * 4))
    figure.pen = ImageDraw.Draw(figure.image)
    size = person["size"] * 4
    figure.spot = lambda point: ((HUMAN_WIDTH / 2 - 6) * 4 + point[0] * size, (HUMAN_HEIGHT - 5) * 4 + point[1] * size)
    is_cooking = name == "zhanna"
    skin, skin_dark = person.get("skin", SKIN), person.get("skin_dark", SKIN_DARK)
    moment = frame / 8 * math.tau
    stride = 0.36 if is_walking and not is_cooking else 0.03

    def draw_leg(hip, step, colour):
        thigh = math.sin(step) * stride
        bend = max(0.0, math.cos(step)) * stride * 1.3
        knee = hip[0] + math.sin(thigh) * 54, hip[1] + math.cos(thigh) * 54
        ankle = knee[0] + math.sin(thigh - bend) * 48, knee[1] + math.cos(thigh - bend) * 48
        figure.limb([hip, knee, ankle], 25, colour)
        figure.oval(ankle[0] - 11, ankle[1] - 5, ankle[0] + 21, ankle[1] + 9, person["shoes"])
        figure.shape([(ankle[0] - 11, ankle[1] + 5), (ankle[0] + 21, ankle[1] + 5), (ankle[0] + 20, ankle[1] + 9), (ankle[0] - 10, ankle[1] + 9)], OUTLINE)

    def draw_arm(shoulder, step, colour, hand):
        turn = math.sin(step) * stride * 1.1
        elbow = shoulder[0] + math.sin(turn) * 38, shoulder[1] + math.cos(turn) * 38
        wrist = elbow[0] + math.sin(turn + 0.35) * 34, elbow[1] + math.cos(turn + 0.35) * 34
        figure.limb([shoulder, elbow, wrist], 12, hand)
        figure.limb([shoulder, elbow], 18, colour)
        if name == "tomi" and hand == skin:
            figure.oval(wrist[0] - 7, wrist[1] - 9, wrist[0] + 6, wrist[1], "#17131a")
        figure.oval(wrist[0] - 7, wrist[1] - 4, wrist[0] + 7, wrist[1] + 11, hand)

    if name == "viivi":
        draw_curls(figure, person, [(-13, -227, 9), (-17, -215, 9), (-18, -203, 9), (-17, -191, 8), (-10, -185, 8), (-4, -189, 7)])
    if not is_cooking:
        draw_arm((4, -186), moment, person["top_dark"], skin_dark)
    draw_leg((5, -104), moment + math.pi, person["legs_dark"])
    draw_leg((-4, -104), moment, person["legs"])
    if name == "tomi":
        front, back = [(11, -198), (22, -185), (28, -164), (29, -138), (28, -96)], [(-27, -96), (-28, -138), (-25, -178), (-16, -198)]
    elif name == "zhanna":
        front, back = [(10, -197), (20, -184), (26, -168), (24, -150), (27, -126), (23, -98)], [(-24, -98), (-25, -126), (-21, -150), (-22, -178), (-15, -197)]
    else:
        front, back = [(10, -197), (20, -184), (25, -166), (25, -138), (27, -100)], [(-26, -100), (-25, -138), (-23, -178), (-15, -197)]
    figure.shape(front + back, person["top"])
    figure.shape([(-7, -196), (-9, -142), (-13, -98)] + back, person["top_dark"])
    figure.shape([(-6, -206), (8, -206), (9, -193), (-8, -193)], skin_dark)
    draw_face(figure, name, person, skin)
    if name == "tomi":
        # a silver chain
        figure.limb([(5, -186), (11, -175), (17, -186)], 1.3, "#c9ced6")
    elif name == "viivi":
        draw_curls(figure, person, [(-16, -194, 7), (-9, -190, 7), (-18, -206, 7), (-11, -203, 7), (-17, -218, 7), (-10, -216, 7), (-15, -230, 7), (-9, -229, 7), (-4, -192, 5), (-5, -239, 7), (5, -242, 6), (14, -242.5, 5), (-11, -240, 7), (-3, -247, 6.5), (7, -246, 6)])
    else:
        # combed back into a loose low ponytail
        for across, down, reach in ((-20, -214, 8), (-24, -205, 8), (-25, -195, 7), (-22, -187, 5)):
            figure.oval(across - reach, down - reach, across + reach, down + reach, person["hair"])
        figure.shape([(17, -239), (10, -250), (-3, -253), (-14, -246), (-20, -232), (-19, -212), (-11, -207), (-9, -222), (-3, -229), (4, -238), (12, -242)], person["hair"])
        for line in ([(6, -248), (-6, -242), (-14, -226)], [(-2, -251), (-12, -240), (-17, -222)], [(-22, -210), (-26, -197)]):
            figure.limb(line, 1.8, person["hair_light"])
        figure.limb([(-16, -217), (-14, -210)], 3, "#c9434a")
        # necklace and the neck of the T-shirt
        figure.shape([(0, -197), (12, -197), (10, -184)], skin)
        figure.limb([(2, -195), (9, -188), (12, -194)], 1.2, "#e3b84f")
        # apron
        figure.shape([(6, -182), (19, -181), (26, -168), (24, -150), (28, -126), (25, -88), (-4, -88), (0, -140)], "#fbf6e6")
        figure.limb([(-21, -142), (23, -142)], 3, "#e8d9b8")
        for row in (-130, -116, -102):
            figure.oval(10, row, 15, row + 5, "#c9434a")
    if name == "viivi":
        for start, end, row in ((6, 21, -166), (6, 16, -161)):
            figure.limb([(start, row), (end, row)], 2.4, "#f0ece2")
        for column in range(4):
            for row in range(3):
                figure.shape([(6 + column * 4, -153 + row * 4), (10 + column * 4, -153 + row * 4), (10 + column * 4, -149 + row * 4), (6 + column * 4, -149 + row * 4)], "#c9434a" if (column + row) % 2 else "#a9a7ac")
    if is_waving:
        # clear of the peak of a cap
        arm = [(-5, -186), (28, -180), (50, -206)] if name == "tomi" else [(-5, -186), (24, -186), (42, -216)]
        figure.limb(arm, 12, skin)
        figure.limb(arm[:2], 16, person["top"])
        figure.oval(arm[2][0] - 7, arm[2][1] - 17, arm[2][0] + 9, arm[2][1] + 1, skin)
    elif is_cooking:
        # stirring in a bowl
        turn = math.sin(moment) * 5
        figure.shape([(24, -140), (60, -140), (54, -120), (30, -120)], "#4f8f96")
        figure.limb([(25, -140), (59, -140)], 3, "#8fc7c0")
        figure.limb([(42 + turn, -170), (42 - turn * 0.6, -138)], 3, "#b0713f")
        for arm, sleeve, shade in (([(-4, -184), (4, -154), (32, -131)], person["top_dark"], skin_dark), ([(-3, -186), (17, -164), (42 + turn, -164)], person["top"], skin)):
            figure.limb(arm, 12, shade)
            figure.limb(arm[:2], 16, sleeve)
            figure.oval(arm[2][0] - 6, arm[2][1] - 6, arm[2][0] + 6, arm[2][1] + 6, shade)
        figure.oval(36 + turn, -171, 49 + turn, -158, skin)
    else:
        draw_arm((-6, -186), moment + math.pi, person["top"], skin)
    return shrink(figure.image)


def draw_relative_strip(name):
    strip = Image.new("RGBA", (HUMAN_WIDTH * 10, HUMAN_HEIGHT))
    for frame in range(10):
        strip.paste(draw_relative(name, frame), (frame * HUMAN_WIDTH, 0))
    return strip


def draw_pekka():
    """In his armchair: with one sock, with both, and the same two smiling."""
    cell = (150, 206)
    strip = Image.new("RGBA", (cell[0] * 4, cell[1]))
    hair, hair_light, shirt, shirt_dark, trousers, trousers_dark = "#a97c4f", "#c49a6a", "#2b2930", "#1f1d24", "#9a9da6", "#7f828c"
    for frame in range(4):
        figure = Figure()
        figure.image = Image.new("RGBA", (cell[0] * 4, cell[1] * 4))
        figure.pen = ImageDraw.Draw(figure.image)
        figure.spot = lambda point: ((75 + point[0]) * 4, (200 + point[1]) * 4)
        for side in (-1, 1):
            figure.limb([(side * 17, -70), (side * 21, -58), (side * 20, -8)], 24, trousers)
            figure.limb([(side * 27, -54), (side * 26, -16)], 3, trousers_dark)
            # the tight end of a sweatpants leg
            figure.shape([(side * 20 - 11, -17), (side * 20 + 11, -17), (side * 20 + 10, -8), (side * 20 - 10, -8)], trousers_dark)
            has_sock = side < 0 or frame % 2
            figure.oval(side * 20 - 13, -12, side * 20 + 13, 4, "#26242b" if has_sock else SKIN)
            if has_sock:
                figure.limb([(side * 20 - 6, -7), (side * 20 + 5, -8)], 2.4, "#45424d")
            else:
                for toe in (-8, -4, 0, 4, 8):
                    figure.limb([(side * 20 + toe, -1), (side * 20 + toe, 2)], 1.2, SKIN_DARK)
        figure.shape([(-26, -140), (26, -140), (33, -110), (31, -62), (-31, -62), (-33, -110)], shirt)
        figure.shape([(-26, -140), (-14, -140), (-17, -62), (-31, -62), (-33, -110)], shirt_dark)
        figure.shape([(-8, -152), (8, -152), (10, -139), (5, -134), (-5, -134), (-10, -139)], SKIN_DARK)
        figure.oval(-19, -196, 19, -148, SKIN)
        # bald on top, very short hair around the sides
        for side in (-1, 1):
            figure.shape([(side * 15.5, -189), (side * 18.5, -184), (side * 20.5, -177), (side * 20.5, -170), (side * 17.5, -170), (side * 16.5, -177), (side * 14.5, -183)], hair)
            figure.limb([(side * 16, -184), (side * 18, -176)], 1.2, hair_light)
        figure.oval(-9, -194, 5, -186, "#fbdcbc")
        for side in (-1, 1):
            figure.oval(side * 20 - 4, -174, side * 20 + 4, -162, SKIN_DARK)
            figure.oval(side * 8 - 2, -176, side * 8 + 2, -170, OUTLINE)
            figure.limb([(side * 5, -181), (side * 12, -181)], 2, hair)
            figure.oval(side * 11 - 4, -167, side * 11 + 4, -160, "#eeb08c")
        figure.oval(-4, -171, 4, -163, SKIN_DARK)
        figure.limb([(-7, -158), (0, -155), (7, -158)] if frame > 1 else [(-5, -157), (5, -157)], 2.4, "#a8584a")
        # the newspaper rests on his knees
        figure.shape([(-32, -100), (0, -94), (32, -100), (32, -66), (0, -60), (-32, -66)], "#f2efe5")
        figure.limb([(0, -94), (0, -60)], 1.6, "#8a8578")
        for side in (-1, 1):
            for row in (-90, -83, -76):
                figure.limb([(side * 6, row), (side * 27, row - 4)], 1.6, "#a9a497")
            # bare arms under short sleeves
            is_waving = frame > 1 and side > 0
            arm = [(28, -130), (46, -140), (50, -166)] if is_waving else [(side * 29, -130), (side * 40, -104), (side * 33, -86)]
            figure.limb(arm, 12, SKIN)
            shoulder, elbow = arm[0], arm[1]
            figure.limb([shoulder, (shoulder[0] + (elbow[0] - shoulder[0]) * 0.65, shoulder[1] + (elbow[1] - shoulder[1]) * 0.65)], 17, shirt if side > 0 else shirt_dark)
            if is_waving:
                figure.oval(43, -182, 58, -165, SKIN)
            else:
                figure.oval(side * 32 - 7, -92, side * 32 + 7, -78, SKIN)
        strip.paste(shrink(figure.image), (frame * cell[0], 0))
    return strip


# ---------- the house ----------

def draw_wall_boards(pen, left, right, shades, floor_colours):
    for edge in range(left, right, 22):
        draw_wood(pen, edge, 0, min(right, edge + 21), 326, dice.choice(shades), shades[0], 0.6)
        pen.line((edge, 0, edge, 326), fill=shades[0])
    pen.rectangle((left, 314, right, 326), fill=WHITE[3], outline=WHITE[1])
    pen.rectangle((left, 327, right, HEIGHT), fill=floor_colours[0])
    for number, row in enumerate((327, 338, 352, 370, 388)):
        pen.line((left, row, right, row), fill=floor_colours[1])
        pen.line((left, row + 1, right, row + 1), fill=floor_colours[2])
        for seam in range(left + number * 61 % 130, right, 130):
            pen.line((seam, row, seam, row + 11 + number * 2), fill=floor_colours[1])


def draw_tiles(pen, left, right):
    pen.rectangle((left, 0, right, 326), fill="#cfe5e2")
    for row in range(-4, 326, 22):
        for edge in range(left, right, 22):
            pen.rectangle((edge, row, edge + 21, row + 21), fill=dice.choice(["#d6ebe8", "#cbe2df", "#d0e7e4"]), outline="#a9c9c6")
    pen.rectangle((left, 196, right, 206), fill="#4f8f96")
    pen.rectangle((left, 327, right, HEIGHT), fill="#8fa3ab")
    for number, row in enumerate((327, 336, 348, 364, 384)):
        pen.line((left, row, right, row), fill="#6d828b")
        spread = 26 + number * 5
        for edge in range(left + number * 9 % spread, right, spread):
            pen.line((edge, row, edge - 3, min(HEIGHT, row + 10 + number * 4)), fill="#6d828b")


def draw_rug(pen, left, right, colour, light):
    pen.polygon([(left + 10, 340), (right - 10, 340), (right, 366), (left, 366)], fill=colour, outline="#33202a")
    pen.polygon([(left + 17, 343), (right - 17, 343), (right - 10, 362), (left + 10, 362)], outline=light)
    for middle in range(left + 34, right - 24, 34):
        pen.polygon([(middle - 9, 353), (middle, 348), (middle + 9, 353), (middle, 358)], fill=light)


def draw_house():
    width = 2600
    picture, pen = new_picture(width)
    pen.rectangle((0, 0, 84, HEIGHT), fill="#1b1118")
    draw_wall_boards(pen, 100, 760, ["#8a9a72", "#b7c497", "#bfcba1", "#b1be90"], ["#a56d48", "#6b3f26", "#ba8059"])
    draw_wall_boards(pen, 760, 1530, PINE[2:5] + ["#b16b36"], ["#8f5b3a", "#6b3f26", "#a56d48"])
    draw_tiles(pen, 1544, width)
    # hall
    draw_door(pen, 147, 44, 261, 330, "#b5482f", "#c9604c", "#5c2210")
    pen.rectangle((133, 331, 275, 344), fill="#7a6a52", outline="#4a3d2c")
    pen.rectangle((312, 90, 460, 99), fill="#7a4526", outline="#3a1f12")
    for middle, bottom, *shades in ((338, 226, "#2f62a8", "#21457c", "#7da6dc"), (386, 214, "#d9a520", "#a97c14", "#f5d983"), (434, 232, "#9c3a4e", "#702436", "#d98593")):
        draw_jacket(pen, middle, bottom, *shades)
    pen.rectangle((478, 291, 566, 299), fill="#a8622f", outline="#3a1f12")
    for left in (482, 554):
        pen.rectangle((left, 299, left + 7, 338), fill="#7a4526", outline="#3a1f12")
    for left, colour in ((494, "#2f62a8"), (524, "#f2c230")):
        pen.polygon([(left, 318), (left + 12, 318), (left + 13, 330), (left + 24, 332), (left + 24, 338), (left, 338)], fill=colour, outline=OUTLINE)
    # doorway to the kitchen
    # chest of drawers with a mirror
    pen.rounded_rectangle((632, 96, 704, 200), 10, fill="#5b3216", outline="#2a1710")
    pen.rounded_rectangle((639, 103, 697, 193), 7, fill="#cfe0e4")
    pen.polygon([(642, 108), (672, 108), (642, 158)], fill="#eaf3f4")
    box(pen, 602, 244, 726, 338, PINE[2:5], "#3a1f12")
    pen.rectangle((596, 237, 732, 246), fill=PINE[4], outline="#3a1f12")
    for row in (252, 280, 308):
        pen.rectangle((610, row, 718, row + 22), fill=PINE[3], outline=PINE[1])
        for left in (640, 692):
            pen.ellipse((left, row + 9, left + 5, row + 14), fill="#f0d9a8", outline=PINE[0])
    pen.rectangle((616, 214, 640, 237), fill="#fbf6e6", outline="#3a1f12")
    for left, row in ((621, 222), (626, 219), (631, 222)):
        pen.ellipse((left, row, left + 3, row + 4), fill=OUTLINE)
    pen.ellipse((623, 226, 632, 233), fill=OUTLINE)
    pen.rectangle((700, 220, 716, 237), fill="#4f8f96", outline=OUTLINE)
    for left, row in ((696, 208), (704, 200), (712, 208)):
        pen.ellipse((left, row, left + 9, row + 9), fill="#e98fb0", outline=OUTLINE)
        pen.line((left + 4, row + 9, 708, 220), fill="#2f6b3a")
    draw_living_room(picture, pen)
    draw_bathroom(pen)
    # the wall of the living room
    pen.rectangle((738, 0, 774, 327), fill=WHITE[2], outline=WHITE[0])
    pen.rectangle((738, 0, 774, 44), fill="#7b4f94", outline="#3a2840")
    for edge in (738, 767):
        pen.rectangle((edge, 44, edge + 7, 327), fill=WHITE[4], outline=WHITE[0])
    pen.polygon([(738, 327), (774, 327), (780, HEIGHT), (732, HEIGHT)], fill="#7a4526", outline="#3a1f12")
    pen.line((742, 328, 737, HEIGHT), fill="#a8622f", width=2)
    # a sign with an armchair
    pen.rectangle((734, 10, 778, 36), fill="#fbf6e6", outline="#3a2840")
    pen.rounded_rectangle((747, 14, 765, 27), 3, fill="#94709c")
    pen.rectangle((743, 22, 769, 31), fill="#7d5a86")
    # the wall of the bathroom, with an opening for the door
    pen.rectangle((1526, 0, 1562, 327), fill=WHITE[2], outline=WHITE[0])
    pen.rectangle((1526, 0, 1562, 44), fill="#4f8f96", outline="#1f454b")
    for edge in (1526, 1555):
        pen.rectangle((edge, 44, edge + 7, 327), fill=WHITE[4], outline=WHITE[0])
    pen.polygon([(1526, 327), (1562, 327), (1568, HEIGHT), (1520, HEIGHT)], fill="#7a4526", outline="#3a1f12")
    pen.line((1530, 328, 1525, HEIGHT), fill="#a8622f", width=2)
    # a sign with a little tub
    pen.rectangle((1522, 10, 1566, 36), fill="#fbf6e6", outline="#1f454b")
    pen.rounded_rectangle((1531, 22, 1557, 31), 3, fill="#4f8f96")
    pen.line((1529, 21, 1559, 21), fill="#1f454b", width=2)
    for left, row in ((1536, 14), (1543, 16), (1550, 13)):
        pen.ellipse((left, row, left + 4, row + 4), fill="#8fc7c0")
    pen.rectangle((width - 14, 0, width, HEIGHT), fill="#2a1710")
    # the view behind the glass is a picture of its own
    pen.rectangle((860, 48, 1012, 260), fill=(0, 0, 0, 0))
    pen.rectangle((1018, 48, 1161, 260), fill=(0, 0, 0, 0))
    return picture


# The yellow, purple and teal doors: colour, light, dark.
DOOR_COLOURS = [KITCHEN_DOOR, ("#7b4f94", "#a583b8", "#3a2840"), ("#4f8f96", "#6fb0b0", "#1f454b")]


def draw_door_sign(pen, middle, thing):
    """What is behind the door: a sausage, a coat, an armchair or a tub."""
    pen.rectangle((middle - 22, 6, middle + 22, 32), fill="#fbf6e6", outline="#3a2840")
    if thing == "kitchen":
        pen.rounded_rectangle((middle - 14, 15, middle + 14, 24), 4, fill="#b5482f", outline="#5c2210")
        pen.line((middle - 10, 17, middle + 6, 17), fill="#e0846c")
    elif thing == "hall":
        pen.polygon([(middle - 4, 11), (middle + 4, 11), (middle + 13, 17), (middle + 9, 21), (middle + 7, 28), (middle - 7, 28), (middle - 9, 21), (middle - 13, 17)], fill="#2f62a8", outline="#21457c")
        pen.line((middle, 12, middle, 27), fill="#7da6dc")
    elif thing == "living":
        pen.rounded_rectangle((middle - 9, 10, middle + 9, 23), 3, fill="#94709c")
        pen.rectangle((middle - 13, 18, middle + 13, 27), fill="#7d5a86")
    else:
        pen.rounded_rectangle((middle - 13, 18, middle + 13, 27), 3, fill="#4f8f96")
        pen.line((middle - 15, 17, middle + 15, 17), fill="#1f454b", width=2)
        for left, row in ((-8, 10), (-1, 12), (6, 9)):
            pen.ellipse((middle + left, row, middle + left + 4, row + 4), fill="#8fc7c0")


def draw_room_ends():
    """The ends of the rooms with their open doorways, then the three doors alone."""
    size = 172
    ends = [("hall", 0, "kitchen", -1), ("hall", 1, "living", 1), ("living", 1, "hall", -1), ("living", 2, "bath", 1), ("bath", 2, "living", -1)]
    picture = Image.new("RGBA", (size * 8, HEIGHT))
    for index, (room, door, sign, side) in enumerate(ends):
        cell, pen = new_picture(size)
        if room == "hall":
            draw_wall_boards(pen, 0, size, ["#8a9a72", "#b7c497", "#bfcba1", "#b1be90"], ["#a56d48", "#6b3f26", "#ba8059"])
        elif room == "living":
            draw_wall_boards(pen, 0, size, PINE[2:5] + ["#b16b36"], ["#8f5b3a", "#6b3f26", "#a56d48"])
        else:
            draw_tiles(pen, 0, size)
        draw_door(pen, 29, 44, 143, 330, *DOOR_COLOURS[door], has_glass=False)
        pen.rectangle((29, 44, 143, 330), fill="#1b1118", outline=DOOR_COLOURS[door][2])
        pen.rectangle((18, 331, 154, 338), fill="#7a4526", outline="#3a1f12")
        draw_door_sign(pen, 86, sign)
        # the corner of the room
        corner = 0 if side < 0 else size - 9
        pen.rectangle((corner, 0, corner + 8, HEIGHT), fill="#5b3216", outline="#2a1710")
        picture.paste(cell, (index * size, 0))
    for index, colours in enumerate(DOOR_COLOURS):
        draw_door(ImageDraw.Draw(picture), (5 + index) * size + 29, 44, (5 + index) * size + 143, 330, *colours, has_glass=False)
    return picture


def draw_living_view():
    """The street behind the living room window."""
    street = make_street.draw_street()
    street.alpha_composite(make_street.draw_street_things())
    return street.crop((230, 104, 790, 317))


def draw_living_room(picture, pen):
    box(pen, 852, 40, 1178, 268, WHITE[2:5], WHITE[0])
    pen.line((1015, 48, 1015, 260), fill=WHITE[4], width=6)
    for left in (822, 1162):
        for fold in range(4):
            pen.rectangle((left + fold * 11, 28, left + fold * 11 + 11, 300 - fold % 2 * 4), fill=("#e3a72f", "#d18f22")[fold % 2])
            pen.line((left + fold * 11, 28, left + fold * 11, 296), fill="#a86b16")
    pen.rectangle((812, 22, 1214, 28), fill="#7a4526", outline="#3a1f12")
    pen.rectangle((846, 262, 1184, 272), fill="#fbfaf6", outline=WHITE[0])
    pen.rectangle((852, 300, 1178, 338), fill=PINE[2], outline="#3a1f12")
    for edge in range(856, 1160, 64):
        pen.rectangle((edge + 4, 306, edge + 58, 332), fill=PINE[3], outline=PINE[1])
    pen.rounded_rectangle((846, 284, 1184, 302), 5, fill="#3f7f86", outline="#1f454b")
    pen.rectangle((850, 286, 1180, 291), fill="#56999d")
    # armchair
    pen.rounded_rectangle((1244, 214, 1376, 330), 12, fill="#7d5a86", outline="#3a2840")
    pen.rounded_rectangle((1256, 222, 1364, 296), 8, fill="#94709c")
    for left, row in ((1284, 246), (1310, 240), (1336, 246)):
        pen.ellipse((left - 2, row - 2, left + 2, row + 2), fill="#7d5a86")
    pen.rounded_rectangle((1240, 288, 1380, 336), 8, fill="#8a6492", outline="#3a2840")
    pen.line((1246, 291, 1374, 291), fill="#ab88b2", width=3)
    for left in (1236, 1360):
        pen.rounded_rectangle((left, 262, left + 24, 338), 8, fill="#94709c", outline="#3a2840")
    # bookcase
    box(pen, 1396, 74, 1514, 338, PINE[1:4], "#3a1f12")
    for row in range(82, 330, 50):
        pen.rectangle((1404, row, 1506, row + 42), fill="#5b3216", outline="#3a1f12")
        left = 1407
        while left < 1494:
            thick, tall = dice.randrange(7, 13), dice.randrange(24, 38)
            if dice.random() < 0.16:
                left += 14
                continue
            pen.rectangle((left, row + 41 - tall, left + thick, row + 41), fill=dice.choice(["#2f62a8", "#c9434a", "#3f7a6b", "#d9a520", "#7b4f94", "#e8d9b8", "#4f8f96"]), outline=OUTLINE)
            pen.line((left + 2, row + 46 - tall, left + thick - 2, row + 46 - tall), fill="#fbf6e6")
            left += thick + 1
    draw_rug(pen, 880, 1150, "#8c3036", "#e8c98f")


def draw_bathroom(pen):
    # washbasin with a mirror
    pen.rounded_rectangle((1836, 96, 1916, 180), 8, fill="#e9f2f3", outline="#6d828b", width=2)
    pen.polygon([(1844, 104), (1876, 104), (1844, 146)], fill="#fbfdfd")
    pen.rounded_rectangle((1822, 222, 1930, 246), 8, fill=WHITE[4], outline=WHITE[0])
    pen.polygon([(1852, 246), (1900, 246), (1892, 332), (1860, 332)], fill=WHITE[3], outline=WHITE[0])
    pen.line((1876, 222, 1876, 208, 1888, 208), fill=STEEL[2], width=4)
    # shelf with bottles
    pen.rectangle((2030, 168, 2150, 174), fill=WHITE[4], outline=WHITE[0])
    for left, colour, tall in ((2040, "#e98f8f", 26), (2060, "#8fc7c0", 34), (2082, "#f2c96a", 22), (2104, "#94709c", 30), (2126, "#6fae6c", 25)):
        pen.rectangle((left, 168 - tall, left + 13, 168), fill=colour, outline=OUTLINE)
        pen.rectangle((left + 3, 162 - tall, left + 10, 168 - tall), fill="#fbf6e6", outline=OUTLINE)
    draw_rug(pen, 1740, 1850, "#4f8f96", "#dff1f4")
    draw_rug(pen, 2010, 2120, "#c96a7a", "#fbe3e6")
    # the tub
    pen.rounded_rectangle((2396, 250, 2572, 338), 16, fill=WHITE[4], outline=WHITE[0], width=2)
    pen.rounded_rectangle((2386, 244, 2582, 258), 6, fill=WHITE[4], outline=WHITE[0], width=2)
    pen.line((2404, 328, 2564, 328), fill=WHITE[2], width=4)
    pen.line((2560, 244, 2560, 110, 2510, 110), fill=STEEL[3], width=5)
    pen.polygon([(2494, 112), (2526, 112), (2532, 122), (2488, 122)], fill=STEEL[2], outline=STEEL[0])
    for index in range(150):
        left, row, size = dice.randrange(2392, 2570), 240 - round(abs(dice.gauss(0, 9))), dice.randrange(6, 15)
        pen.ellipse((left, row, left + size, row + size), fill=dice.choice(["#ffffff", "#eaf6fa", "#d8edf5"]), outline="#b4d3e0")


def draw_jacket(pen, middle, bottom, colour, dark, light):
    """A jacket on a hook, with sleeves, a collar and buttons."""
    for side in (-1, 1):
        sleeve = [(middle + side * 9, 116), (middle + side * 21, 126), (middle + side * 25, bottom - 34), (middle + side * 15, bottom - 32), (middle + side * 13, 140)]
        pen.polygon(sleeve, fill=dark, outline=OUTLINE)
        pen.line((middle + side * 24, bottom - 40, middle + side * 16, bottom - 38), fill=light, width=2)
    pen.polygon([(middle - 7, 110), (middle + 7, 110), (middle + 15, 122), (middle + 17, bottom), (middle - 17, bottom), (middle - 15, 122)], fill=colour, outline=OUTLINE)
    pen.polygon([(middle - 7, 109), (middle + 7, 109), (middle, 124)], fill=dark, outline=OUTLINE)
    pen.line((middle, 124, middle, bottom - 1), fill=dark, width=2)
    for row in range(134, bottom - 8, 18):
        pen.rectangle((middle + 3, row, middle + 5, row + 2), fill=light)
    for side in (-1, 1):
        pen.line((middle + side * 6, bottom - 34, middle + side * 13, bottom - 36), fill=dark, width=2)
    pen.rectangle((middle - 2, 98, middle + 2, 109), fill="#3a1f12")


def draw_house_things():
    """Things on the floor that a dog can pretend to be: boots, toys, cushions and laundry."""
    picture, pen = new_picture(2600)
    for left, colour, light in ((324, "#2b2b31", "#54545e"), (358, "#3f7a6b", "#5a9685"), (392, "#2b2b31", "#54545e"), (426, "#7b4f94", "#946aad")):
        for shift in (0, 13):
            pen.polygon([(left + shift, 312), (left + shift + 9, 312), (left + shift + 10, 336), (left + shift + 18, 339), (left + shift + 18, 346), (left + shift, 346)], fill=colour, outline=OUTLINE)
            pen.line((left + shift + 2, 315, left + shift + 2, 342), fill=light)
    # a basket of toys
    for middle, colour, light in ((800, "#94709c", "#b795bd"), (838, "#2b2b31", "#54545e")):
        for side in (-9, 9):
            pen.ellipse((middle + side - 5, 270, middle + side + 5, 280), fill=colour, outline=OUTLINE)
        pen.ellipse((middle - 13, 273, middle + 13, 304), fill=colour, outline=OUTLINE)
        pen.ellipse((middle - 6, 286, middle + 6, 296), fill=light)
        pen.point([(middle - 5, 283), (middle + 5, 283), (middle, 288)], fill="#fbf6e6")
    pen.ellipse((810, 284, 828, 302), fill="#c8da2c", outline=OUTLINE)
    pen.polygon([(778, 298), (862, 298), (856, 348), (784, 348)], fill="#c8a878", outline=OUTLINE)
    for row in range(304, 344, 7):
        for column in range(786 + row // 7 % 2 * 5, 852, 10):
            pen.line((column, row, column + 5, row), fill="#9c7b4e", width=2)
    # cushions
    for left, top, colour, light in ((1174, 326, "#3f7f86", "#56999d"), (1179, 306, "#5c3873", "#7b4f94")):
        pen.rounded_rectangle((left, top, left + 54, top + 21), 9, fill=colour, outline=OUTLINE)
        pen.line((left + 8, top + 5, left + 44, top + 5), fill=light, width=2)
        pen.ellipse((left + 25, top + 9, left + 29, top + 13), fill=light)
    # laundry baskets
    for left, shades in ((1590, ("#c8a878", "#9c7b4e", "#e0c79c")), (1638, ("#b98f5c", "#8a683c", "#d6b483"))):
        pen.polygon([(left, 282), (left + 60, 282), (left + 57, 348), (left + 3, 348)], fill=shades[0], outline=OUTLINE)
        for row in range(288, 344, 7):
            for column in range(left + 5 + row // 7 % 2 * 5, left + 52, 10):
                pen.line((column, row, column + 5, row), fill=shades[1], width=2)
        pen.rounded_rectangle((left - 3, 274, left + 63, 284), 3, fill=shades[2], outline=OUTLINE)
    return picture


def draw_towel_heap():
    picture, pen = new_picture(130, 60)
    for index, (left, right, top, colour) in enumerate(((6, 124, 40, "#8fc7c0"), (12, 118, 28, "#fbf6e6"), (4, 110, 48, "#e98f8f"))):
        pen.rounded_rectangle((left, top, right, top + 14), 6, fill=colour, outline="#6f747e")
        pen.line((left + 8, top + 10, right - 8, top + 10), fill="#b9ad92")
    return picture


# ---------- the street in front of the house ----------

def draw_passer_by(name):
    """Somebody from the guard window, close up."""
    frames, cell = make_street.WALK_FRAMES + 3, (180, 250)
    strip = Image.new("RGBA", (cell[0] * frames, cell[1]))
    for frame in range(frames):
        moment = frame / make_street.WALK_FRAMES * math.tau if frame < make_street.WALK_FRAMES else 0.25
        make_street.DETAIL = 10
        # the last picture is standing and waiting
        make_street.IS_WAITING = frame == frames - 1
        figure = make_street.PEOPLE[name](*((0, math.pi / 2) if make_street.IS_WAITING else (frame, moment)))
        make_street.IS_WAITING = False
        make_street.DETAIL = 4
        strip.paste(shrink(figure.image), (frame * cell[0], 0))
    return strip


def draw_strange_dog():
    """Eight steps, and two pictures of standing still."""
    pictures = make_street.brown_dog_frames(100)
    strip = Image.new("RGBA", (180 * 10, 250))
    for cell, frame in enumerate([*range(8), 0, 0]):
        strip.paste(pictures[frame], (cell * 180 + 40, 246 - pictures[frame].height))
    return strip


def draw_street_far():
    width = 1700
    picture, pen = new_picture(width, colour="#c6dcdf")
    for row in range(0, 240):
        pen.line((0, row, width, row), fill=("#9cc3d4", "#a9cbd8", "#b6d3dc", "#c6dcdf", "#d5e4e1")[min(4, row // 48)])
    for left, top in ((160, 40), (520, 74), (860, 30), (1240, 62)):
        for shift, size in ((0, 24), (24, 38), (58, 26)):
            pen.ellipse((left + shift, top - size // 2, left + shift + size * 2, top + size // 2), fill="#eef3ef")
    for index in range(4200):
        left = dice.randrange(-20, width)
        crown = abs(((left + 20) % 230) - 115) * 0.7
        row, size = round(272 - dice.random() * (130 - crown)), dice.randrange(8, 20)
        pen.ellipse((left, row, left + size, row + size), fill=["#7c5c22", "#a87a1f", "#cf9c22", "#e5bd3f"][min(3, index // 1100)])
    houses = ((60, "#c9584a", "#7a2f28", "#4d4552"), (470, "#dfc07a", "#8a6a2c", "#5c3a32"), (880, "#7fa3a8", "#3f5e63", "#3c3a4a"), (1300, "#d98f6a", "#87502f", "#4d4552"))
    for left, wall, dark, roof in houses:
        pen.rectangle((left, 130, left + 230, 300), fill=wall, outline=dark)
        for row in range(138, 300, 9):
            pen.line((left + 1, row, left + 229, row), fill=dark if row % 27 == 3 else wall)
        pen.polygon([(left - 22, 134), (left + 40, 58), (left + 190, 58), (left + 252, 134)], fill=roof, outline=OUTLINE)
        pen.rectangle((left + 150, 32, left + 172, 70), fill=dark, outline=OUTLINE)
        for window in (left + 26, left + 160):
            pen.rectangle((window, 164, window + 44, 220), fill="#fbf6e6", outline=dark)
            pen.rectangle((window + 4, 168, window + 40, 216), fill="#8fb4c4")
            pen.line((window + 22, 168, window + 22, 216), fill="#fbf6e6", width=3)
        pen.rectangle((left + 94, 180, left + 134, 270), fill=dark, outline=OUTLINE)
    pen.rectangle((0, 250, width, 282), fill="#5b7a42")
    for index in range(1500):
        left, size = dice.randrange(-8, width), dice.randrange(7, 15)
        row = dice.randrange(236, 272)
        pen.ellipse((left, row, left + size, row + size), fill=["#33462a", "#456035", "#5b7a42", "#6d8d4c"][min(3, index // 380)])
    pen.rectangle((0, 280, width, HEIGHT), fill="#bdb7ad")
    return picture


def draw_pavement():
    width = 2800
    picture, pen = new_picture(width)
    # gardens of the neighbours
    pen.rectangle((0, 322, 900, 334), fill="#a09a90")
    pen.rectangle((880, 276, width, 334), fill=GRASS[2])
    scatter(pen, (880, 277, width, 333), [GRASS[3], GRASS[1], *LEAVES[2:4]], 1500)
    for left in (1080, 1500, 1930, 2360):
        pen.polygon([(left, 276), (left + 34, 276), (left + 52, 334), (left - 8, 334)], fill="#c4bdb0", outline="#8f8a82")
    pen.rectangle((0, 334, width, 372), fill="#b5afa5")
    for number, row in enumerate((334, 346, 360)):
        pen.line((0, row, width, row), fill="#a09a90")
        for edge in range(number * 23 % 60, width, 60):
            pen.line((edge, row, edge - 6, row + 12 + number * 2), fill="#a09a90")
    # the road runs in front of the house
    pen.rectangle((0, 372, width, 378), fill="#d3cdc2", outline="#8f8a82")
    pen.rectangle((0, 379, width, HEIGHT), fill="#6d6e77")
    scatter(pen, (0, 380, width, HEIGHT), ["#7c7d86", "#5f606a"], 1200)
    for left in range(430, 580, 26):
        pen.polygon([(left + 4, 380), (left + 18, 380), (left + 14, HEIGHT), (left, HEIGHT)], fill="#e8e5dc")
    scatter(pen, (0, 336, width, 398), LEAVES, 500, (2, 6))
    draw_house_front(pen)
    things = draw_street_furniture()
    picture.alpha_composite(things.crop((410, 0, 2300, HEIGHT)), (910, 0))
    return picture


def draw_house_front(pen):
    """The same doors and windows as inside, in the same order."""
    draw_plank_wall(pen, 0, 900, 0, 326)
    pen.rectangle((894, 0, 908, 330), fill=WHITE[4], outline=WHITE[0])
    pen.rectangle((0, 308, 900, 330), fill="#7d7a74", outline="#4c4a46")
    draw_door(pen, 101, 40, 215, 326, "#b5482f", "#c9604c", "#5c2210")
    pen.rectangle((84, 322, 232, 342), fill="#a57a52", outline="#5b3c22")
    pen.rectangle((90, 342, 226, 348), fill="#7d5735", outline="#5b3c22")
    pen.rectangle((246, 118, 274, 140), fill="#fbf6e6", outline=OUTLINE)
    pen.ellipse((256, 129, 264, 136), fill=OUTLINE)
    for left, top in ((253, 125), (258, 122), (263, 125)):
        pen.ellipse((left, top, left + 3, top + 4), fill=OUTLINE)
    # living room
    box(pen, 332, 40, 658, 268, WHITE[2:5], WHITE[0])
    pen.rectangle((340, 48, 650, 260), fill="#c9874c", outline=WHITE[0])
    for edge in range(362, 640, 22):
        pen.line((edge, 49, edge, 259), fill="#b0713f")
    pen.rounded_rectangle((590, 178, 650, 262), 8, fill="#94709c", outline="#3a2840")
    pen.rectangle((372, 236, 624, 259), fill="#3f7f86", outline="#1f454b")
    for left in (341, 616):
        for fold in range(3):
            pen.rectangle((left + fold * 11, 49, left + fold * 11 + 11, 259), fill=("#e3a72f", "#d18f22")[fold % 2])
            pen.line((left + fold * 11, 49, left + fold * 11, 259), fill="#a86b16")
    pen.line((495, 48, 495, 260), fill=WHITE[4], width=6)
    pen.rectangle((324, 262, 666, 273), fill="#fbfaf6", outline=WHITE[0])
    # bathroom
    box(pen, 750, 70, 826, 160, WHITE[2:5], WHITE[0])
    pen.rectangle((758, 78, 818, 152), fill="#cfe5e2", outline=WHITE[0])
    for row in range(84, 150, 8):
        pen.line((760, row, 816, row), fill="#b9d8d4")
    pen.line((788, 78, 788, 152), fill=WHITE[4], width=4)
    # house number and a lamp
    pen.rectangle((698, 100, 722, 122), fill="#2f62a8", outline=OUTLINE)
    pen.line((710, 105, 710, 117), fill="#fbf6e6", width=3)
    pen.rectangle((50, 96, 62, 120), fill="#f7e6a6", outline=OUTLINE)
    pen.polygon([(44, 97), (56, 86), (68, 97)], fill="#3a4048", outline=OUTLINE)


def draw_street_furniture():
    picture, pen = new_picture(2300)
    # letter box
    pen.rectangle((470, 262, 476, 344), fill="#5b3c22", outline=OUTLINE)
    pen.rounded_rectangle((446, 232, 500, 268), 6, fill="#e2a72f", outline=OUTLINE)
    pen.rectangle((456, 242, 490, 246), fill=OUTLINE)
    # board for the patrol
    for post in (704, 786):
        pen.rectangle((post, 210, post + 6, 344), fill="#5b3c22", outline=OUTLINE)
    pen.rectangle((692, 196, 804, 274), fill="#c79a63", outline="#4d2f16", width=2)
    for left, top, colour in ((702, 206, "#fbf6e6"), (740, 210, "#f2d9a8"), (770, 204, "#fbf6e6"), (706, 240, "#dfe7ee"), (748, 244, "#fbf6e6")):
        pen.rectangle((left, top, left + 26, top + 26), fill=colour, outline="#8a6a40")
        for row in range(top + 6, top + 22, 5):
            pen.line((left + 4, row, left + 21, row), fill="#9a8a74")
    # bench
    for left in (1040, 1148):
        pen.rectangle((left, 296, left + 7, 346), fill="#4d535c", outline="#23292f")
    pen.rectangle((1028, 288, 1168, 298), fill="#b0713f", outline="#4d2f16")
    for left in (1044, 1146):
        pen.rectangle((left, 234, left + 6, 289), fill="#4d535c", outline="#23292f")
    for row in (238, 256):
        pen.rectangle((1032, row, 1164, row + 10), fill="#a5683a", outline="#4d2f16")
    # lamp posts
    for middle in (600, 1330, 2120):
        pen.rectangle((middle - 3, 20, middle + 3, 344), fill="#3a4048", outline="#23292f")
        pen.rectangle((middle - 7, 310, middle + 7, 344), fill="#3a4048", outline="#23292f")
        pen.rectangle((middle - 46, 16, middle + 3, 22), fill="#3a4048", outline="#23292f")
        pen.polygon([(middle - 60, 24), (middle - 24, 24), (middle - 18, 38), (middle - 66, 38)], fill="#f7e6a6", outline="#23292f")
    # bus shelter with two stops
    pen.rectangle((1560, 118, 1960, 132), fill="#2f6f73", outline="#1a3f42")
    for post in (1572, 1756, 1940):
        pen.rectangle((post, 132, post + 8, 344), fill="#4d535c", outline="#23292f")
    pen.rectangle((1580, 140, 1755, 300), fill=(180, 212, 218, 70), outline="#6f9aa0")
    pen.rectangle((1764, 140, 1939, 300), fill=(180, 212, 218, 70), outline="#6f9aa0")
    for left, colour in ((1606, "#e98fb0"), (1862, "#5b9a4b")):
        pen.rectangle((left, 146, left + 44, 190), fill=colour, outline=OUTLINE)
        pen.ellipse((left + 11, 154, left + 33, 176), fill="#fbf6e6", outline=OUTLINE)
    # a bow tie for the groomer, a tree for the forest
    pen.polygon([(1619, 158), (1628, 165), (1619, 172)], fill="#c9302c")
    pen.polygon([(1637, 158), (1628, 165), (1637, 172)], fill="#c9302c")
    pen.polygon([(1884, 156), (1893, 170), (1875, 170)], fill="#2f6b3a")
    pen.rectangle((1883, 170, 1885, 174), fill="#5b3c22")
    pen.rectangle((1640, 286, 1900, 294), fill="#c48a5b", outline="#4d2f16")
    for left in (1652, 1880):
        pen.rectangle((left, 294, left + 6, 344), fill="#4d535c", outline="#23292f")
    # hedge at the end of the street
    draw_blob(pen, 2290, 352, 90, 190, ["#24391f", "#2f4a28", "#3d5e33", "#4f7540"], 900, (7, 16))
    return picture


def draw_large_bus():
    """The side with the driver: windows all along, the doors are on the other side."""
    bus = make_street.draw_bus()
    bus = bus.resize((round(bus.width * 2.5), round(bus.height * 2.5)), Image.NEAREST)
    for door in (285, 667):
        bus.paste(bus.crop((272, 0, 282, 270)).resize((118, 270), Image.NEAREST), (door, 0))
        bus.paste(bus.crop((158, 40, 276, 170)), (door, 40))
    return bus


# ---------- the groomer ----------

SALON_WIDTH = 2200


def draw_salon():
    picture, pen = new_picture(SALON_WIDTH, colour="#f3cdd0")
    for edge in range(0, SALON_WIDTH, 36):
        pen.rectangle((edge, 0, edge + 17, 240), fill="#efc2c7")
    pen.rectangle((0, 240, SALON_WIDTH, 326), fill="#fbf0e6")
    for edge in range(0, SALON_WIDTH, 54):
        pen.rectangle((edge + 5, 252, edge + 48, 316), fill="#f5e4d6", outline="#dcc3b2")
    pen.rectangle((0, 236, SALON_WIDTH, 243), fill="#c96a7a", outline="#8f4152")
    pen.rectangle((0, 327, SALON_WIDTH, HEIGHT), fill="#8cc0bb")
    for number, (top, bottom) in enumerate(((327, 337), (337, 350), (350, 368), (368, HEIGHT))):
        for index in range(number % 2, SALON_WIDTH // 44 + 3, 2):
            lean = [round((row - 327) * 0.35) for row in (top, bottom)]
            edges = index * 44 - 20
            pen.polygon([(edges - lean[0], top), (edges + 44 - lean[0], top), (edges + 44 - lean[1], bottom), (edges - lean[1], bottom)], fill="#e2efea")
    pen.line((0, 327, SALON_WIDTH, 327), fill="#5d908d", width=2)
    # way out and the front desk
    draw_door(pen, 45, 44, 159, 330, "#4f8f96", "#6fb0b0", "#1f454b")
    pen.rectangle((186, 246, 316, 338), fill="#c96a7a", outline="#6d2f3d")
    pen.rectangle((180, 236, 322, 248), fill="#fbf0e6", outline="#6d2f3d")
    for edge in range(196, 306, 22):
        pen.rectangle((edge, 256, edge + 14, 330), fill="#d98593")
    pen.rectangle((222, 210, 288, 236), fill="#fbf6e6", outline="#6d2f3d")
    pen.ellipse((246, 214, 264, 232), fill="#dff1f4", outline="#6d2f3d")
    pen.line((255, 217, 255, 223, 260, 226), fill="#6d2f3d")
    # round mirrors and pictures of tidy dogs
    for middle in (400, 1480, 1870):
        pen.ellipse((middle - 40, 80, middle + 40, 160), fill="#e9f2f3", outline="#c98343", width=4)
        pen.polygon([(middle - 22, 96), (middle - 2, 96), (middle - 22, 132)], fill="#fbfdfd")
    # shelves with bottles
    for left, right, top in ((690, 850, 190), ):
        pen.rectangle((left, top, right, top + 8), fill="#c98343", outline="#5c3414")
        for bracket in (left + 16, right - 22):
            pen.polygon([(bracket, top + 8), (bracket + 6, top + 8), (bracket + 3, top + 24)], fill="#8a5a24")
    pen.rectangle((1080, 176, 1290, 184), fill="#c98343", outline="#5c3414")
    for index, left in enumerate(range(1090, 1280, 20)):
        tall = 20 + index * 7 % 17
        pen.rectangle((left, 176 - tall, left + 13, 176), fill=["#e98f8f", "#8fc7c0", "#f2c96a", "#94709c", "#6fae6c"][index % 5], outline=OUTLINE)
        pen.rectangle((left + 3, 170 - tall, left + 10, 176 - tall), fill="#fbf6e6", outline=OUTLINE)
    # high cabinet that divides the salon
    pen.rectangle((980, 164, 1044, 340), fill="#8fc7c0", outline="#2f5f5b", width=2)
    pen.rectangle((974, 158, 1050, 168), fill="#b5dcd6", outline="#2f5f5b")
    for top in (174, 224):
        pen.rectangle((988, top, 1036, top + 44), fill="#a5d4cd", outline="#2f5f5b")
        pen.ellipse((1026, top + 19, 1032, top + 25), fill="#f2c230", outline=OUTLINE)
    # the pool where dogs are washed
    pen.rectangle((1290, 336, 1710, HEIGHT), fill="#4f97ad")
    pen.rectangle((1290, 336, 1710, 348), fill="#3f7f95")
    for edge in range(1296, 1706, 26):
        pen.rectangle((edge, 338, edge + 18, 340), fill="#7dbccd")
    for start, end in ((1280, 1294), (1706, 1720)):
        pen.rectangle((start, 330, end, HEIGHT), fill="#fbf6e6", outline="#6d828b")
    # a stand with a velvet cushion
    pen.rectangle((1770, 296, 1836, 340), fill="#fbf0e6", outline="#8a6a5a")
    pen.rounded_rectangle((1764, 286, 1842, 298), 5, fill="#8c3036", outline="#4d1a20")
    # photo corner
    pen.polygon([(1930, 30), (2140, 30), (2140, 330), (2160, 366), (1910, 366), (1930, 330)], fill="#7fb0a4", outline="#3f6a5f")
    pen.polygon([(1930, 326), (2140, 326), (2160, 366), (1910, 366)], fill="#8fc0b4")
    for left, top in ((1960, 70), (2000, 130), (2050, 84), (2098, 140), (1976, 190), (2076, 210), (2020, 248)):
        pen.polygon([(left - 8, top - 5), (left, top), (left - 8, top + 5)], fill="#a9d0c4")
        pen.polygon([(left + 8, top - 5), (left, top), (left + 8, top + 5)], fill="#a9d0c4")
    pen.rectangle((1922, 22, 2148, 32), fill="#5b3216", outline=OUTLINE)
    return picture


def draw_salon_door():
    """The lower door of the cabinet, big enough for two terriers."""
    picture, pen = new_picture(60, 66)
    pen.rectangle((0, 0, 59, 65), fill="#1d3a38", outline="#2f5f5b")
    pen.rectangle((4, 56, 55, 65), fill="#5d908d")
    return picture


def draw_dryer():
    """Columns: off, on."""
    picture, pen = new_picture(2 * 84, 40)
    for frame in range(2):
        left = frame * 84
        pen.rounded_rectangle((left + 6, 14, left + 78, 39), 7, fill="#e98fb0", outline="#7a2f4a", width=2)
        pen.rectangle((left + 12, 17, left + 72, 19), fill="#f6b9cf")
        pen.rectangle((left + 14, 6, left + 70, 15), fill="#6f747e", outline="#33383f")
        for slot in range(left + 18, left + 68, 7):
            pen.rectangle((slot, 8, slot + 3, 13), fill="#23292f" if frame == 0 else "#ffd98a")
        pen.ellipse((left + 60, 24, left + 70, 34), fill="#6d2f3d" if frame == 0 else "#7fe08a", outline=OUTLINE)
    return picture


def draw_pedal():
    """Columns: up, pressed."""
    picture, pen = new_picture(2 * 110, 14)
    for frame in range(2):
        left, top = frame * 110, 2 + frame * 5
        pen.rectangle((left + 4, 9, left + 105, 13), fill="#4d535c", outline="#23292f")
        pen.rounded_rectangle((left + 8, top, left + 101, top + 6), 3, fill="#f2c230", outline="#7a5a16")
        pen.line((left + 14, top + 2, left + 94, top + 2), fill="#ffe487")
    return picture


def draw_camera():
    picture, pen = new_picture(90, 170)
    for foot in (8, 45, 82):
        pen.line((45, 60, foot, 168), fill="#33383f", width=4)
    pen.rectangle((16, 16, 74, 60), fill="#4d535c", outline="#1b1820", width=2)
    pen.rectangle((26, 8, 48, 17), fill="#33383f", outline="#1b1820")
    pen.ellipse((2, 24, 32, 54), fill="#33383f", outline="#1b1820", width=2)
    pen.ellipse((8, 30, 26, 48), fill="#5e8fb0", outline="#1b1820")
    pen.ellipse((11, 32, 17, 38), fill="#dff1f4")
    pen.rectangle((56, 22, 68, 30), fill="#fbf6e6")
    return picture


# ---------- the forest ----------

FOREST_WIDTH = 4400
CLEARINGS, CLEARING_WIDTH = 3, 800
OPENINGS = (300, 480, 660)
STREAMS = ((3300, 3344), (3560, 3604), (3850, 3896), (4060, 4106))
FALLEN = ((3440, 3490), (3720, 3770), (3960, 4010))


def draw_forest_far():
    width = 2300
    picture, pen = new_picture(width, colour="#a9b89a")
    for row in range(0, 330):
        pen.line((0, row, width, row), fill=("#8fa79a", "#9db3a0", "#abbfa6", "#b9caad", "#c6d4b4")[min(4, row // 60)])
    for shade, amount, wide in (("#8a9f88", 60, (12, 26)), ("#6f8871", 46, (16, 32))):
        for _ in range(amount):
            left, size = dice.randrange(-20, width), dice.randrange(*wide)
            pen.rectangle((left, 0, left + size, 330), fill=shade)
        for _ in range(amount * 9):
            left, row, size = dice.randrange(-30, width), dice.randrange(-20, 90), dice.randrange(24, 60)
            pen.ellipse((left, row, left + size, row + size * 0.6), fill=shade)
    pen.rectangle((0, 300, width, HEIGHT), fill="#55693f")
    return picture


def draw_spruce(pen, middle, half, base=332):
    pen.rectangle((middle - half, 0, middle + half, base), fill="#5a3f2e", outline="#2c1c14")
    pen.rectangle((middle - half + 2, 0, middle - half + 5, base), fill="#785742")
    pen.rectangle((middle + half - 6, 0, middle + half - 1, base), fill="#432c20")
    for _ in range(30):
        row, left = dice.randrange(0, base - 14), dice.randrange(middle - half + 4, middle + half - 6)
        pen.line((left, row, left, row + dice.randrange(5, 16)), fill="#432c20", width=2)
    pen.polygon([(middle - half - 12, base + 5), (middle - half, base - 20), (middle + half, base - 20), (middle + half + 12, base + 5)], fill="#4d3527", outline="#2c1c14")


def draw_forest():
    picture, pen = new_picture(FOREST_WIDTH)
    pen.rectangle((0, 316, FOREST_WIDTH, HEIGHT), fill="#5f6d3c")
    pen.rectangle((0, 358, FOREST_WIDTH, HEIGHT), fill="#4e5a31")
    scatter(pen, (0, 317, FOREST_WIDTH, 358), ["#728249", "#83934f", "#4e5a31", "#8a6a3a"], 4200)
    scatter(pen, (0, 358, FOREST_WIDTH, HEIGHT), ["#434e2a", "#5f6d3c", "#7a5c33"], 2600)
    bush = ["#24391f", "#33502c", "#456638", "#587c45"]
    for clearing in range(CLEARINGS):
        start = clearing * CLEARING_WIDTH
        draw_blob(pen, start + 480, 330, 390, 150, bush, 1900, (10, 22))
        for middle in OPENINGS:
            pen.ellipse((start + middle - 48, 196, start + middle + 48, 330), fill="#131c12")
            pen.rectangle((start + middle - 48, 262, start + middle + 48, 332), fill="#131c12")
            pen.polygon([(start + middle - 30, 338), (start + middle + 30, 338), (start + middle + 18, 288), (start + middle - 18, 288)], fill="#6b5230")
            for _ in range(80):
                turn, size = math.pi + dice.random() * math.pi, dice.randrange(8, 18)
                left, row = start + middle + math.cos(turn) * 52, 262 + math.sin(turn) * 68
                pen.ellipse((left - size / 2, row - size / 2, left + size / 2, row + size / 2), fill=dice.choice(bush))
        draw_spruce(pen, start + 120, 24)
        # the branch of the owl
        pen.line((start + 140, 176, start + 212, 166), fill="#4d3527", width=9)
        for _ in range(26):
            left, row = start + 176 + dice.randrange(0, 60), 160 + dice.randrange(-8, 18)
            pen.ellipse((left, row, left + 12, row + 8), fill=dice.choice(bush)) if left > start + 206 else None
        for index in range(620):
            left, row, size = start + CLEARING_WIDTH - 52 + dice.randrange(0, 90), dice.randrange(-6, 344), dice.randrange(9, 20)
            pen.ellipse((left, row, left + size, row + size), fill=bush[min(3, index // 160)])
    # the place with the hollow log
    for middle, half in ((2560, 22), (2880, 26), (3060, 20)):
        draw_spruce(pen, middle, half)
    pen.rounded_rectangle((2640, 262, 2830, 344), 26, fill="#6d4c34", outline="#2c1c14", width=2)
    for _ in range(60):
        left, row = dice.randrange(2650, 2790), dice.randrange(270, 338)
        pen.line((left, row, left + dice.randrange(8, 30), row), fill=dice.choice(["#523724", "#865f43"]))
    pen.ellipse((2782, 262, 2838, 344), fill="#a87f55", outline="#2c1c14", width=2)
    pen.ellipse((2792, 274, 2832, 338), fill="#1c120c")
    for left in range(2652, 2780, 9):
        pen.ellipse((left, 257 + dice.randrange(0, 4), left + 15, 268), fill=dice.choice(["#5b7a42", "#74934f"]))
    # the way home
    for middle, half in ((3190, 18), (3395, 26), (3640, 20), (3810, 24), (4030, 18), (4180, 26)):
        draw_spruce(pen, middle, half, 328)
    for left, right in STREAMS:
        for row in range(334, HEIGHT):
            lean, wide = round((row - 334) * 0.3), round((row - 334) * 0.12)
            pen.line((left - lean - wide - 5, row, right - lean + wide + 5, row), fill="#3a2c1e")
            pen.line((left - lean - wide, row, right - lean + wide, row), fill="#3f7f95" if row > 338 else "#2f5a6e")
        for _ in range(12):
            row = dice.randrange(342, HEIGHT - 3)
            edge = left - round((row - 334) * 0.3) + dice.randrange(2, 26)
            pen.line((edge, row, edge + dice.randrange(6, 14), row), fill=dice.choice(["#8cc4d4", "#6aa7ba", "#c9e6ec"]))
        for edge in (left - 8, right + 4):
            pen.ellipse((edge - 6, 330, edge + 8, 340), fill="#9a978f", outline="#4c4a46")
    for left, right in FALLEN:
        pen.rounded_rectangle((left - 12, 332, right + 12, 356), 11, fill="#6d4c34", outline="#2c1c14", width=2)
        pen.line((left, 337, right, 337), fill="#8f6a4a", width=2)
        pen.ellipse((right - 4, 332, right + 13, 356), fill="#c79a63", outline="#2c1c14")
    for _ in range(26):
        middle = dice.choice([dice.randrange(200, 2350), dice.randrange(2480, 2620), dice.randrange(2930, 3250)])
        colour = dice.choice(["#c9302c", "#b0713f", "#d9a520"])
        pen.rectangle((middle - 2, 330, middle + 2, 340), fill="#fbf0dc")
        pen.pieslice((middle - 8, 322, middle + 8, 338), 180, 360, fill=colour, outline=OUTLINE)
    # a lantern at the edge of the forest
    pen.rectangle((4297, 180, 4303, 346), fill="#33383f", outline="#121216")
    pen.rectangle((4286, 150, 4314, 184), fill="#ffe08a", outline="#33383f", width=3)
    pen.polygon([(4280, 150), (4300, 136), (4320, 150)], fill="#33383f")
    return picture


def draw_owl():
    """Columns: awake, blinking, asking."""
    picture, pen = new_picture(3 * 48, 60)
    for frame in range(3):
        left = frame * 48
        pen.polygon([(left + 9, 12), (left + 13, 0), (left + 20, 9)], fill="#6d4c34", outline=OUTLINE)
        pen.polygon([(left + 28, 9), (left + 35, 0), (left + 39, 12)], fill="#6d4c34", outline=OUTLINE)
        pen.ellipse((left + 6, 6, left + 42, 57), fill="#7d5a3e", outline=OUTLINE)
        pen.ellipse((left + 13, 28, left + 35, 56), fill="#c9a87c")
        for row in range(32, 54, 5):
            for spot in range(left + 17 + row % 2 * 2, left + 33, 5):
                pen.line((spot, row, spot + 1, row + 1), fill="#7d5a3e")
        pen.pieslice((left + 2, 18, left + 16, 56), 90, 270, fill="#5a3f2e", outline=OUTLINE)
        pen.pieslice((left + 32, 18, left + 46, 56), 270, 90, fill="#5a3f2e", outline=OUTLINE)
        for eye in (left + 16, left + 32):
            pen.ellipse((eye - 8, 11, eye + 8, 27), fill="#e8d3ae", outline="#5a3f2e")
            if frame == 1:
                pen.line((eye - 5, 19, eye + 5, 19), fill=OUTLINE, width=2)
            else:
                pen.ellipse((eye - 5, 14, eye + 5, 24), fill="#f2b32e")
                pen.ellipse((eye - 2, 17, eye + 2, 21), fill="#1b1820")
        pen.polygon([(left + 21, 24), (left + 27, 24), (left + 24, 31)], fill="#e08a3c", outline=OUTLINE)
        if frame == 2:
            pen.ellipse((left + 21, 30, left + 27, 36), fill="#4d1c14")
        for foot in (left + 16, left + 27):
            pen.rectangle((foot, 55, foot + 6, 59), fill="#e08a3c")
    return picture


def draw_blanket():
    picture, pen = new_picture(76, 30)
    pen.polygon([(2, 10), (68, 4), (74, 26), (6, 29)], fill="#3f6fae", outline=OUTLINE)
    pen.line((4, 15, 71, 9), fill="#e8d9b8", width=2)
    pen.line((6, 26, 73, 22), fill="#e8d9b8", width=2)
    return picture


PICTURES = {
    "yard-far": draw_yard_far, "yard": draw_yard, "hedge-hole": draw_hedge_hole, "leaf-piles": draw_leaf_piles, "hedgehog": draw_hedgehog,
    "human": draw_human_strip, "house": draw_house, "house-things": draw_house_things, "room-ends": draw_room_ends, "living-view": draw_living_view, "pekka": draw_pekka,
    **{name: partial(draw_relative_strip, name) for name in FAMILY}, "towels": draw_towel_heap,
    "street-far": draw_street_far, "other-dog": draw_strange_dog, "pavement": draw_pavement, "bus": draw_large_bus,
    "salon": draw_salon, "salon-door": draw_salon_door, "dryer": draw_dryer, "pedal": draw_pedal, "camera": draw_camera,
    "forest-far": draw_forest_far, "forest": draw_forest, "owl": draw_owl, "blanket": draw_blanket,
    **{name: partial(draw_passer_by, name) for name in make_street.PEOPLE},
}


def make_picture(name):
    dice.seed(name)
    make_street.dice.seed(name)
    PICTURES[name]().save(PLACES / f"{name}.png")


if __name__ == "__main__":
    PLACES.mkdir(exist_ok=True)
    with ProcessPoolExecutor(4) as workers:
        list(workers.map(make_picture, sys.argv[1:] or PICTURES))
    print("Places written to", PLACES)
