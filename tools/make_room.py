"""Draws the kitchen. One centimetre is about 1.45 pixels, the same scale as the dogs."""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

PROJECT = Path(__file__).resolve().parent.parent
ART = PROJECT / "art"
WIDTH, HEIGHT = 1720, 400
OPENING = 172
KITCHEN_DOOR = ("#d39a1e", "#eec35a", "#5c3d0a")  # colour, light, dark
WALL_END, FURNITURE_BASE, WALK_LINE = 326, 338, 352
PINE = ["#6d3a1b", "#8a4d25", "#a8622f", "#bb743c", "#cc884c", "#dea066"]
WHITE = ["#6f747e", "#a4a9b3", "#c8ccd4", "#e2e4e8", "#f5f5f3"]
STEEL = ["#2b303b", "#4b5260", "#7d8594", "#a9b0bc", "#cfd4dc"]
RED_TILE = ["#6b231b", "#8c3125", "#a63f2f", "#b84e3a"]
OUTLINE = "#3a1f12"
dice = random.Random(7)


def box(pen, left, top, right, bottom, shades, outline=OUTLINE):
    """A block with light on its top and left edges. Shades go from dark to light."""
    pen.rectangle((left, top, right, bottom), fill=shades[1], outline=outline)
    pen.line((left + 1, top + 1, right - 1, top + 1), fill=shades[2])
    pen.line((left + 1, top + 1, left + 1, bottom - 1), fill=shades[2])
    pen.line((left + 1, bottom - 1, right - 1, bottom - 1), fill=shades[0])
    pen.line((right - 1, top + 2, right - 1, bottom - 1), fill=shades[0])


def draw_wood(pen, left, top, right, bottom, base, grain, amount):
    pen.rectangle((left, top, right, bottom), fill=base)
    for _ in range(int((right - left) * (bottom - top) / 260 * amount)):
        column, row = dice.randint(left, right), dice.randint(top, bottom)
        pen.line((column, row, column, min(bottom, row + dice.randint(6, 26))), fill=grain)


def draw_wall(pen):
    for left in range(0, WIDTH, 20):
        base = dice.choice(PINE[2:4] + ["#b16b36"])
        draw_wood(pen, left, 0, left + 19, WALL_END, base, PINE[2] if base != PINE[2] else "#985628", 1)
        pen.line((left, 0, left, WALL_END), fill=PINE[0])
        pen.line((left + 1, 0, left + 1, WALL_END), fill=PINE[4])
        if dice.random() < 0.45:
            knot = dice.randint(120, 300)
            pen.ellipse((left + 8, knot, left + 12, knot + 7), fill=PINE[1], outline=PINE[2])
    pen.rectangle((0, WALL_END - 12, WIDTH, WALL_END), fill=PINE[1])
    pen.line((0, WALL_END - 12, WIDTH, WALL_END - 12), fill=PINE[4])
    pen.line((0, WALL_END, WIDTH, WALL_END), fill=PINE[0])


def draw_floor(pen, right=WIDTH):
    top, row = WALL_END + 1, 0
    for height in (8, 10, 12, 14, 16, 18):
        width = height * 3
        for left in range(-width if row % 2 else -width // 2, right, width):
            pen.rectangle((left, top, left + width - 1, top + height - 1), fill=dice.choice(RED_TILE[2:3] * 3 + ["#9d3a2b", "#ad4534"]))
            pen.line((left, top, left + width - 1, top), fill=RED_TILE[3])
            pen.line((left, top + height - 1, left + width - 1, top + height - 1), fill=RED_TILE[0])
            pen.line((left, top, left, top + height - 1), fill=RED_TILE[0])
        top, row = top + height, row + 1


def draw_door(pen):
    box(pen, 26, -4, 154, WALL_END + 4, PINE[1:4])
    box(pen, 34, -2, 146, WALL_END + 4, WHITE[2:5], WHITE[0])
    box(pen, 48, 236, 132, 312, WHITE[1:4], WHITE[1])
    box(pen, 56, 244, 124, 304, WHITE[2:5], WHITE[1])
    pen.rectangle((48, -4, 132, 218), fill="#a9c3c9", outline=WHITE[0])
    for start in (60, 96):
        pen.polygon([(start, 217), (start + 24, 136), (start + 35, 136), (start + 11, 217)], fill="#bcd3d6")
    pen.rectangle((132, -4, 146, 330), fill=WHITE[3])
    pen.line((132, 0, 132, 218), fill=WHITE[0])
    pen.line((90, 0, 90, 218), fill=WHITE[3], width=4)
    pen.rectangle((48, 130, 132, 134), fill=WHITE[3], outline=WHITE[2])
    box(pen, 136, 186, 142, 208, STEEL[2:5], STEEL[1])
    pen.rectangle((126, 192, 140, 195), fill=STEEL[3], outline=STEEL[1])
    # leads on their hooks
    box(pen, 166, 142, 206, 150, PINE[3:6])
    for hook, lead, length in ((174, "#c9303a", 74), (188, "#2389ac", 60), (199, "#2b2b31", 66)):
        pen.rectangle((hook - 1, 148, hook + 1, 154), fill=STEEL[4])
        pen.line((hook - 2, 154, hook - 3, 150 + length), fill=lead, width=2)
        pen.line((hook + 2, 154, hook + 3, 150 + length), fill=lead, width=2)
        pen.arc((hook - 4, 144 + length, hook + 4, 154 + length), 0, 180, fill=lead, width=2)


def draw_washing_machine(pen):
    left, top = 215, FURNITURE_BASE - 123
    box(pen, left, top, left + 87, FURNITURE_BASE, WHITE[2:5], STEEL[1])
    pen.rectangle((left + 1, top + 1, left + 86, top + 7), fill="#ffffff")
    pen.rectangle((left + 1, top + 8, left + 86, top + 26), fill=WHITE[2])
    pen.line((left + 1, top + 27, left + 86, top + 27), fill=WHITE[1])
    pen.rectangle((left + 6, top + 12, left + 30, top + 22), fill=WHITE[3], outline=WHITE[1])
    pen.rectangle((left + 38, top + 13, left + 54, top + 21), fill="#1f3a33", outline=STEEL[1])
    pen.line((left + 41, top + 17, left + 50, top + 17), fill="#71e0a0")
    pen.ellipse((left + 65, top + 11, left + 77, top + 23), fill=STEEL[3], outline=STEEL[1])
    pen.line((left + 71, top + 12, left + 71, top + 17), fill=STEEL[0])
    pen.ellipse((left + 14, top + 38, left + 74, top + 98), fill=STEEL[3], outline=STEEL[1])
    pen.ellipse((left + 17, top + 41, left + 71, top + 95), fill=STEEL[4], outline=STEEL[2])
    pen.ellipse((left + 22, top + 46, left + 66, top + 90), fill="#1b2130", outline=STEEL[0])
    box(pen, left + 60, FURNITURE_BASE - 15, left + 78, FURNITURE_BASE - 6, WHITE[1:4], WHITE[1])
    pen.rectangle((left + 4, FURNITURE_BASE, left + 12, FURNITURE_BASE + 2), fill=STEEL[0])
    pen.rectangle((left + 75, FURNITURE_BASE, left + 83, FURNITURE_BASE + 2), fill=STEEL[0])
    # washing powder
    box(pen, left + 6, top - 26, left + 25, top + 4, ["#1c5c8f", "#2f86c4", "#6ab8e6"], "#143a5a")
    pen.ellipse((left + 9, top - 20, left + 22, top - 8), fill="#f7d44a")
    pen.line((left + 9, top - 3, left + 22, top - 3), fill="#ffffff")


def draw_wicker_basket(pen):
    left, right, top = 314, 376, FURNITURE_BASE - 48
    pen.polygon([(left, top), (right, top), (right - 5, FURNITURE_BASE + 4), (left + 5, FURNITURE_BASE + 4)], fill="#b98a4b", outline="#5b3a1a")
    for row in range(top + 4, FURNITURE_BASE + 3, 4):
        inset = 1 + (row - top) * 5 // 52
        for column in range(left + inset + 1, right - inset - 3, 6):
            start = column + (3 if row // 4 % 2 else 0)
            pen.line((start, row, min(start + 3, right - inset - 1), row), fill="#8a6230")
            pen.line((start, row + 1, min(start + 3, right - inset - 1), row + 1), fill="#d9ad6b")
    pen.rounded_rectangle((left - 3, top - 7, right + 3, top + 3), 3, fill="#cfa160", outline="#5b3a1a")
    pen.line((left, top - 5, right, top - 5), fill="#ecca8d")
    for column in range(left + 1, right, 5):
        pen.line((column, top - 1, column + 2, top - 1), fill="#8a6230")


def draw_window(room, pen):
    left, right, bottom = 462, 682, 226
    box(pen, left - 8, -4, right + 8, bottom + 2, WHITE[2:5], WHITE[0])
    room.paste((0, 0, 0, 0), (left, 0, right, bottom - 4))
    for start, end in ((left, left + 5), (left + 107, left + 113), (right - 5, right)):
        pen.rectangle((start, 0, end, bottom - 4), fill=WHITE[4], outline=WHITE[1])
    pen.rectangle((left, bottom - 9, right, bottom - 3), fill=WHITE[4], outline=WHITE[1])
    # the sill is deep enough to sit on
    pen.rectangle((left - 14, bottom - 1, right + 14, bottom + 9), fill="#fbfaf6", outline=WHITE[0])
    pen.rectangle((left - 14, bottom + 9, right + 14, bottom + 15), fill=WHITE[2], outline=WHITE[0])
    pen.line((left - 10, bottom + 16, right + 10, bottom + 16), fill=PINE[1], width=2)
    # curtains
    for side, direction in ((left - 24, 1), (right + 24, -1)):
        for fold in range(4):
            start = side + direction * fold * 9
            edges = sorted((start, start + direction * 9))
            pen.rectangle((edges[0], 0, edges[1], 214 - fold * 3), fill=("#e3a72f", "#d18f22")[fold % 2])
            pen.line((edges[0], 0, edges[0], 214 - fold * 3), fill="#a86b16")
            for row in range(8, 206, 18):
                pen.rectangle((edges[0] + 2, row, edges[0] + 6, row + 5), fill="#f4cf69")
    # flower on the sill
    pen.polygon([(650, 208), (672, 208), (669, 229), (653, 229)], fill="#c2603a", outline="#5c2715")
    pen.line((651, 211, 671, 211), fill="#e08a5f")
    for angle in range(200, 345, 16):
        reach = dice.randint(14, 24)
        tip = (661 + math.cos(math.radians(angle)) * reach, 208 + math.sin(math.radians(angle)) * reach)
        pen.line((661, 208, *tip), fill="#3f7a3b", width=2)
        pen.ellipse((tip[0] - 3, tip[1] - 3, tip[0] + 3, tip[1] + 3), fill=dice.choice(["#d94f6a", "#ee7f93", "#5b9a4b"]))


def draw_radiator(pen):
    pen.rectangle((486, 254, 658, 330), fill=WHITE[2], outline=WHITE[0])
    for left in range(488, 656, 12):
        pen.rectangle((left, 256, left + 7, 328), fill=WHITE[4])
        pen.line((left + 8, 256, left + 8, 328), fill=WHITE[1])
        pen.line((left, 256, left, 328), fill=WHITE[3])
    pen.rectangle((484, 251, 660, 256), fill=WHITE[4], outline=WHITE[0])
    box(pen, 660, 314, 672, 322, WHITE[1:4], WHITE[0])
    pen.line((666, 322, 666, 332), fill=STEEL[3], width=2)


def draw_pouf(pen):
    left, right, top = 508, 600, 303
    pen.rounded_rectangle((left + 3, top + 12, right - 3, 348), 5, fill="#6d7428", outline="#33370f")
    for column in range(left + 9, right - 5, 10):
        pen.line((column, top + 18, column, 346), fill="#59601f")
        pen.line((column + 1, top + 18, column + 1, 346), fill="#7f8733")
    pen.rounded_rectangle((left, top, right, top + 20), 8, fill="#a3a83a", outline="#3f4414")
    pen.rounded_rectangle((left + 4, top + 2, right - 4, top + 10), 4, fill="#bcc14f")
    pen.line((left + 8, top + 15, right - 8, top + 15), fill="#858b2c")


def draw_chair(pen, left, back_on_left):
    right, seat = left + 52, 272
    wood = ["#7c4520", "#a3622f", "#c9874a"]
    back = left if back_on_left else right - 6
    box(pen, back, 196, back + 6, 344, wood)
    front = right - 6 if back_on_left else left
    box(pen, front, seat + 6, front + 6, 344, wood)
    for row in (200, 218, 236):
        reach = (back + 6, back + 12) if back_on_left else (back - 6, back)
        box(pen, reach[0], row, reach[1], row + 8, wood)
    pen.line((left + 7, 314, right - 7, 314), fill=wood[0], width=3)
    box(pen, left - 2, seat - 2, right + 2, seat + 8, wood)
    pen.rounded_rectangle((left + 1, seat - 6, right - 1, seat + 3), 3, fill="#c9434a", outline="#5e1a20")
    pen.line((left + 4, seat - 4, right - 4, seat - 4), fill="#e8777a")


def draw_table(pen):
    left, right, top = 800, 1040, 226
    wood = ["#8a5126", "#b8763b", "#dda05c"]
    for leg in (left + 22, right - 30):
        box(pen, leg, top + 14, leg + 8, 338, ["#5e3417", "#7c4820", "#94592b"])
    pen.rectangle((left + 14, top + 16, right - 14, top + 28), fill="#7c4820", outline=OUTLINE)
    pen.polygon([(left + 12, top - 2), (right - 12, top - 2), (right, top + 12), (left, top + 12)], fill="#e0a766", outline=OUTLINE)
    for row in (top + 2, top + 6, top + 9):
        for _ in range(9):
            start = dice.randint(left + 16, right - 60)
            pen.line((start, row, start + dice.randint(10, 40), row), fill="#cc8f4e")
    # cloth
    pen.polygon([(870, top - 2), (970, top - 2), (978, top + 12), (862, top + 12)], fill="#f3efe4", outline="#a29c8d")
    for column in range(874, 972, 14):
        pen.polygon([(column, top - 1), (column + 6, top - 1), (column + 7, top + 11), (column, top + 11)], fill="#cf4a4a")
    pen.line((864, top + 5, 976, top + 5), fill="#e9b7ae", width=2)
    box(pen, left, top + 12, right, top + 21, wood)
    for leg in (left + 6, right - 17):
        box(pen, leg, top + 21, leg + 11, 347, wood)


def draw_lamp(pen):
    pen.line((920, 0, 920, 122), fill="#2b2320", width=2)
    pen.polygon([(908, 122), (932, 122), (956, 148), (884, 148)], fill="#c9434a", outline="#4d1519")
    pen.polygon([(910, 124), (917, 124), (902, 146), (890, 146)], fill="#e5777a")
    pen.ellipse((912, 144, 928, 156), fill="#fff3bd", outline="#d9a94a")


def draw_beds(pen, front_pen):
    for left, colour in ((1104, ["#1d5f7c", "#2b86aa", "#62b6d3"]), (1190, ["#8f1f2b", "#c53742", "#ea7278"])):
        right = left + 78
        pen.rounded_rectangle((left, 322, right, 352), 11, fill=colour[0], outline="#1c1720")
        pen.rounded_rectangle((left + 9, 330, right - 9, 352), 8, fill="#efe2c6", outline=colour[0])
        for _ in range(26):
            column, row = dice.randint(left + 14, right - 14), dice.randint(334, 348)
            pen.line((column, row, column + 3, row), fill="#d8c69f")
        front_pen.rounded_rectangle((left - 1, 351, right + 1, 364), 6, fill=colour[1], outline="#1c1720")
        front_pen.line((left + 5, 353, right - 5, 353), fill=colour[2])


def draw_bowls(pen):
    for left, colour, filling in ((632, "#2b86aa", "#a9dcea"),):
        pen.ellipse((left, 336, left + 22, 343), fill=filling, outline="#20242c")
        pen.polygon([(left, 340), (left + 22, 340), (left + 25, 350), (left - 3, 350)], fill=colour, outline="#20242c")
        pen.line((left + 1, 342, left + 21, 342), fill="#8cd0e6")


def draw_fridge(room, pen):
    left, top = 1282, FURNITURE_BASE - 268
    box(pen, left, top, left + 88, FURNITURE_BASE, WHITE[2:5], STEEL[1])
    pen.line((left + 1, top + 178, left + 87, top + 178), fill=STEEL[1], width=2)
    box(pen, left + 6, top + 128, left + 10, top + 168, STEEL[2:5], STEEL[1])
    box(pen, left + 6, top + 188, left + 10, top + 220, STEEL[2:5], STEEL[1])
    pen.rectangle((left + 3, FURNITURE_BASE - 7, left + 85, FURNITURE_BASE - 1), fill=STEEL[1])
    # photos held by magnets
    for name, column, row, magnet in (("laku", 24, 62, "#e0b32e"), ("navi", 52, 74, "#c9303a"), ("logan", 30, 106, "#2389ac")):
        photo = Image.open(PROJECT / "sprites" / name / "portrait.png").convert("RGBA")
        photo = photo.crop((0, 0, 64, 64)).resize((24, 24), Image.BOX)
        x, y = left + column, top + row
        pen.rectangle((x, y, x + 28, y + 33), fill="#fbf8ee", outline=WHITE[1])
        pen.rectangle((x + 2, y + 2, x + 26, y + 26), fill="#7fb0a4")
        room.alpha_composite(photo, (x + 2, y + 3))
        pen.rectangle((x + 12, y - 2, x + 16, y + 2), fill=magnet, outline="#2b2320")


def draw_counter(pen):
    left, right, top = 1370, 1664, FURNITURE_BASE - 130
    box(pen, left, top + 8, right, FURNITURE_BASE, PINE[2:5])
    pen.rectangle((left + 2, FURNITURE_BASE - 9, right - 2, FURNITURE_BASE), fill="#2f1a10")
    for row in range(3):
        start = top + 18 + row * 35
        box(pen, left + 6, start, left + 56, start + 30, PINE[3:6], PINE[1])
        pen.rectangle((left + 24, start + 12, left + 38, start + 15), fill=STEEL[4], outline=STEEL[1])
    oven = left + 64
    box(pen, oven, top + 10, oven + 86, FURNITURE_BASE - 9, WHITE[2:5], STEEL[1])
    pen.rectangle((oven + 1, top + 11, oven + 85, top + 28), fill=WHITE[2])
    for knob in range(5):
        pen.ellipse((oven + 8 + knob * 15, top + 15, oven + 16 + knob * 15, top + 23), fill=STEEL[0])
        pen.point((oven + 12 + knob * 15, top + 16), fill="#ffffff")
    box(pen, oven + 8, top + 38, oven + 78, top + 98, STEEL[0:3], STEEL[0])
    pen.rectangle((oven + 14, top + 48, oven + 72, top + 90), fill="#231a1c")
    pen.polygon([(oven + 20, top + 90), (oven + 38, top + 48), (oven + 48, top + 48), (oven + 30, top + 90)], fill="#3b2e30")
    pen.rectangle((oven + 12, top + 33, oven + 74, top + 36), fill=STEEL[4], outline=STEEL[1])
    # towel on the oven door
    pen.rectangle((oven + 48, top + 34, oven + 66, top + 68), fill="#f1ece0", outline="#99917f")
    for row in (top + 54, top + 59, top + 64):
        pen.line((oven + 49, row, oven + 65, row), fill="#2f86c4")
    for door in (left + 158, left + 226):
        box(pen, door, top + 18, door + 62, FURNITURE_BASE - 14, PINE[3:6], PINE[1])
        box(pen, door + 8, top + 28, door + 54, FURNITURE_BASE - 24, PINE[2:5], PINE[1])
        pen.ellipse((door + 4, top + 64, door + 8, top + 68), fill="#f0d9a8", outline=PINE[0])
    # the worktop
    pen.rectangle((left - 5, top - 2, right + 4, top + 8), fill="#e6dac0", outline="#5b4a35")
    pen.rectangle((left - 5, top + 8, right + 4, top + 13), fill="#b9a983", outline="#5b4a35")
    for _ in range(150):
        pen.point((dice.randint(left - 3, right + 2), dice.randint(top, top + 6)), fill=dice.choice(["#cdbd99", "#f6eedc"]))
    pen.rectangle((oven + 2, top - 1, oven + 84, top + 6), fill="#2a2a30", outline=STEEL[0])
    for plate in (oven + 10, oven + 50):
        pen.ellipse((plate, top, plate + 26, top + 5), fill="#4a4a54", outline="#17171b")


def draw_open_cupboard(pen):
    """The right door under the worktop, swung open."""
    top = FURNITURE_BASE - 130
    left, right, bottom = 1597, 1657, FURNITURE_BASE - 15
    pen.rectangle((left, top + 19, right, bottom), fill="#24150f", outline=PINE[0])
    pen.rectangle((left + 1, top + 62, right - 1, top + 65), fill=PINE[2], outline="#1a0d08")
    for pot, base, colour in ((left + 8, top + 61, STEEL[2]), (left + 34, top + 61, "#a5323a")):
        pen.rectangle((pot, base - 15, pot + 19, base), fill=colour, outline="#140b08")
        pen.line((pot + 2, base - 13, pot + 2, base - 3), fill=STEEL[4])
        pen.rectangle((pot - 2, base - 17, pot + 21, base - 15), fill=STEEL[3], outline="#140b08")
    pen.ellipse((left + 6, bottom - 12, left + 40, bottom - 2), fill="#d9dde4", outline="#140b08")
    # the door, seen almost from its edge
    pen.polygon([(right, top + 18), (right + 13, top + 12), (right + 13, bottom + 8), (right, bottom + 1)], fill=PINE[3], outline=PINE[0])
    pen.line((right + 2, top + 19, right + 2, bottom), fill=PINE[5])


def draw_wall_tiles(pen):
    for row in range(5):
        for left in range(1370, 1664, 16):
            shade = dice.choice(["#e6e9df", "#dfe4d9", "#ebeee6"])
            pen.rectangle((left, 128 + row * 16, left + 15, 143 + row * 16), fill=shade, outline="#b7bfae")
    for left in range(1386, 1664, 64):
        pen.polygon([(left + 8, 163), (left + 13, 168), (left + 8, 173), (left + 3, 168)], fill="#5e94a6")


def draw_counter_items(pen):
    top = FURNITURE_BASE - 130
    # kettle
    pen.polygon([(1446, top - 26), (1466, top - 26), (1471, top + 2), (1441, top + 2)], fill="#c9434a", outline="#4d1519")
    pen.line((1446, top - 20, 1444, top - 2), fill="#ef8b8c", width=2)
    pen.arc((1444, top - 40, 1468, top - 18), 180, 360, fill="#2b2320", width=3)
    pen.polygon([(1470, top - 14), (1479, top - 22), (1480, top - 18), (1471, top - 6)], fill="#a5323a", outline="#4d1519")
    # tap
    pen.rectangle((1545, top - 26, 1548, top), fill=STEEL[3], outline=STEEL[1])
    pen.arc((1545, top - 34, 1564, top - 16), 180, 360, fill=STEEL[3], width=3)
    pen.rectangle((1536, top + 1, 1580, top + 5), fill=STEEL[2], outline=STEEL[1])
    # the plate where the sausage was
    pen.ellipse((1596, top - 2, 1640, top + 6), fill="#ffffff", outline="#6b7080")
    pen.ellipse((1604, top, 1632, top + 4), fill="#e3e6ea")
    for crumb in ((1612, 1), (1619, 2), (1624, 1), (1608, 3), (1629, 3)):
        pen.point((crumb[0], top + crumb[1]), fill="#a5482f")


def draw_wall_cupboards(pen):
    for left in (1370, 1444, 1518, 1592):
        box(pen, left, -4, left + 72, 124, PINE[3:6], PINE[0])
        box(pen, left + 9, 4, left + 63, 114, PINE[2:5], PINE[1])
        pen.ellipse((left + 62, 98, left + 66, 102), fill="#f0d9a8", outline=PINE[0])
    pen.rectangle((1368, 124, 1666, 128), fill=PINE[1], outline=PINE[0])


def draw_bar_stool(pen):
    left, seat = 1318 + 72, 272
    for start, end in ((left + 8, left + 2), (left + 36, left + 42)):
        pen.line((start, seat + 6, end, 346), fill=OUTLINE, width=6)
        pen.line((start, seat + 6, end, 345), fill="#a3622f", width=3)
    pen.rectangle((left + 5, 314, left + 39, 317), fill="#c9874a", outline=OUTLINE)
    pen.rounded_rectangle((left - 2, seat - 5, left + 46, seat + 6), 4, fill="#2b86aa", outline="#16323f")
    pen.line((left + 3, seat - 3, left + 41, seat - 3), fill="#7cc4dc")


def draw_wall_things(pen):
    # clock
    pen.ellipse((744, 120, 780, 156), fill="#f7f3e6", outline="#5b3a1a", width=3)
    for hour in range(12):
        angle = math.radians(hour * 30)
        pen.point((762 + math.cos(angle) * 13, 138 + math.sin(angle) * 13), fill="#2b2320")
    pen.line((762, 138, 762, 128), fill="#2b2320", width=2)
    pen.line((762, 138, 770, 142), fill="#2b2320", width=2)
    # shelf with jars above the dog beds
    pen.rectangle((1090, 192, 1254, 198), fill=PINE[4], outline=PINE[0])
    for bracket in (1106, 1234):
        pen.polygon([(bracket, 199), (bracket + 6, 199), (bracket, 210)], fill=PINE[1])
    for left, colour, height in ((1098, "#d9a520", 26), (1122, "#b8523a", 22), (1146, "#7a9a4e", 28), (1206, "#e8dcc0", 24), (1228, "#8a5a34", 30)):
        pen.rectangle((left, 191 - height, left + 17, 191), fill="#cfe0dd", outline="#5f7672")
        pen.rectangle((left + 2, 191 - height + 9, left + 15, 189), fill=colour)
        pen.rectangle((left - 1, 188 - height, left + 18, 193 - height), fill="#c9434a", outline="#4d1519")
        pen.line((left + 3, 191 - height + 7, left + 3, 187), fill="#f4fbfa")
    for left, colour in ((1170, "#2f86c4"), (1177, "#d9a520"), (1184, "#5b9a4b"), (1191, "#c9434a")):
        box(pen, left, 160, left + 7, 191, [colour] * 3, "#2b2320")


def draw_rug(pen):
    pen.polygon([(812, 340), (1028, 340), (1046, 368), (794, 368)], fill="#2f6f73", outline="#173538")
    pen.polygon([(824, 343), (1016, 343), (1031, 364), (809, 364)], fill="#3f8f8c", outline="#e8cf8f")
    for column in range(836, 1010, 24):
        pen.polygon([(column, 354), (column + 9, 349), (column + 18, 354), (column + 9, 359)], fill="#e8cf8f")
    for column in range(796, 1044, 5):
        pen.line((column, 369, column, 371), fill="#e8cf8f")


def light_the_room(room):
    """Warm light from the window and the lamp, in a few dithered steps."""
    pixels = np.asarray(room, float).copy()
    rows, columns = np.mgrid[0:HEIGHT, 0:WIDTH]
    window = np.exp(-(((columns - 590) / 300) ** 2 + ((rows - 230) / 190) ** 2))
    lamp = np.exp(-(((columns - 920) / 210) ** 2 + ((rows - 170) / 170) ** 2)) * 0.8
    kitchen = np.exp(-(((columns - 1500) / 230) ** 2 + ((rows - 200) / 180) ** 2)) * 0.6
    door = np.exp(-(((columns - 90) / 160) ** 2 + ((rows - 200) / 200) ** 2)) * 0.6
    light = 0.70 + 0.42 * np.clip(window + lamp + kitchen + door, 0, 1)
    sunbeam = (columns > 520 + (rows - WALL_END) * 1.6) & (columns < 700 + (rows - WALL_END) * 1.6) & (rows > WALL_END)
    stripe = np.abs(columns - (610 + (rows - WALL_END) * 1.6)) < 4
    light = light + 0.2 * (sunbeam & ~stripe)
    pattern = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.5
    steps = 0.06
    light = np.round(light / steps + pattern[rows % 4, columns % 4] * 0.9) * steps
    warmth = np.array([1.03, 1.0, 0.92])
    pixels[..., :3] = np.clip(pixels[..., :3] * light[..., None] * np.where(light[..., None] > 0.9, warmth, (0.97, 0.96, 1.04)), 0, 255)
    return Image.fromarray(pixels.astype(np.uint8), "RGBA")


def draw_outside():
    """The yard: autumn trees, a neighbour and a white fence. It moves slower than the room."""
    view = Image.new("RGBA", (420, 240), "#bfd6dc")
    pen = ImageDraw.Draw(view)
    for row in range(0, 90):
        pen.line((0, row, 420, row), fill=("#a9cbd8", "#b6d3dc", "#c6dcdf", "#d5e4e1")[min(3, row // 24)])
    for left, top in ((40, 24), (190, 40), (330, 18)):
        for shift, size in ((0, 14), (12, 20), (28, 15)):
            pen.ellipse((left + shift, top - size // 2, left + shift + size * 2, top + size // 2), fill="#eef3ef")
    for index in range(1500):
        left = dice.randrange(-10, 420)
        crown = abs((left % 104) - 52) * 0.6
        row, size = round(142 - dice.random() * (78 - crown)), dice.randrange(5, 13)
        pen.ellipse((left, row, left + size, row + size), fill=["#8a6420", "#b9851e", "#d9a520", "#f0c93f"][min(3, index // 380)])
    pen.rectangle((44, 112, 134, 180), fill="#dcb766", outline="#8a6a34")
    pen.polygon([(34, 114), (56, 82), (122, 82), (144, 114)], fill="#5b4a56", outline="#3a2c38")
    for left in (58, 98):
        pen.rectangle((left, 122, left + 20, 146), fill="#8fb4c4", outline="#fbf6e6")
    pen.rectangle((0, 178, 420, 240), fill="#82964c")
    for row in (150, 170):
        pen.rectangle((0, row, 420, row + 4), fill="#dcd9d2", outline="#a29e96")
    for left in range(0, 420, 11):
        pen.polygon([(left, 188), (left, 142), (left + 4, 136), (left + 8, 142), (left + 8, 188)], fill="#f5f3ec", outline="#a29e96")
    fallen = []
    for _ in range(120):
        left, row = dice.randrange(420), dice.randrange(185, 197)
        fallen.append((left, row, dice.choice(["#d9a520", "#a8b06b", "#c77a24"])))
    for left, row, colour in fallen:
        depth = 192 + (row - 185) * 4
        pen.line((left, depth, left + 2, depth), fill=colour)
    return view


def draw_plush_duck():
    """Logan's white plush duck: soft, round, and loved for years."""
    fine, size = 8, (40, 36)
    large = Image.new("RGBA", (size[0] * fine, size[1] * fine))
    pen = ImageDraw.Draw(large)
    white, shade, deep, beak, beak_shade = "#fbf9f4", "#e3ddd8", "#c3bab9", "#f2a33c", "#cf7a22"
    for colour, *shape in (
        (beak, 10, 29, 18, 34), (beak, 19, 29, 27, 34), (beak_shade, 10, 32, 18, 34), (beak_shade, 19, 32, 27, 34),
        (shade, 1, 12, 9, 22), (shade, 3, 12, 31, 32), (white, 3, 11, 31, 29), (white, 2, 12, 9, 20),
        (shade, 17, 2, 33, 19), (white, 17, 1, 33, 17),
        (beak_shade, 29, 9, 39, 15), (beak, 29, 7, 39, 13),
        (deep, 8, 16, 21, 27), (shade, 8, 15, 21, 25), (white, 9, 15, 20, 21),
        ("#f3c3bd", 25, 11, 29, 14), ("#2a1c26", 26, 6, 29, 10), ("#ffffff", 27, 6.5, 28, 7.5),
    ):
        pen.ellipse([edge * fine for edge in shape], fill=colour)
    small = large.resize(size, Image.NEAREST)
    # a soft dark edge around everything
    solid = np.pad(np.asarray(small)[..., 3] > 0, 1)
    edge = (solid[:-2, 1:-1] | solid[2:, 1:-1] | solid[1:-1, :-2] | solid[1:-1, 2:]) & ~solid[1:-1, 1:-1]
    pixels = np.asarray(small).copy()
    pixels[edge] = (84, 72, 84, 255)
    return Image.fromarray(pixels, "RGBA")


def draw_piles():
    """Things to dig in, whole on the first row and dug on the second."""
    cell_width, cell_height = 72, 60
    sheet = Image.new("RGBA", (cell_width * 8, cell_height * 2))
    ground = cell_height - 4

    def heap(cell, colours, left, right, top, cloths):
        """Soft crumpled cloth: every cloth keeps one colour and has its own folds."""
        middle, reach, height = (left + right) / 2, (right - left) / 2, ground - top
        seeds = [(middle + dice.uniform(-0.8, 0.8) * reach, ground - dice.uniform(0.05, 0.85) * height, dice.uniform(0, 3), colours[index % len(colours)])
                 for index in range(cloths)]
        owners = {}
        for row in range(top - 2, ground + 1):
            for column in range(left - 2, right + 3):
                across = (column - middle) / reach
                if abs(across) > 0.98:
                    continue
                bumps = 0.07 * math.sin(column * 0.55 + top) + 0.05 * math.sin(column * 0.23)
                if (ground - row) / height > math.sqrt(max(0, 1 - abs(across) ** 2.4)) * (0.95 + bumps):
                    continue
                owners[column, row] = min(range(cloths), key=lambda index: (seeds[index][0] - column) ** 2 + 2.6 * (seeds[index][1] - row) ** 2)
        for (column, row), owner in owners.items():
            around = [owners.get((column + right_step, row + down_step)) for right_step, down_step in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            seed_column, seed_row, twist, (base, light, dark) = seeds[owner]
            fold = math.sin((column - seed_column) * 0.5 + (row - seed_row) * 0.85 * math.cos(twist) + twist)
            colour = "#33272a" if None in around else dark if any(other != owner for other in around) or fold < -0.72 else light if fold > 0.62 else base
            cell.putpixel((column, row), tuple(int(colour[start:start + 2], 16) for start in (1, 3, 5)) + (255,))

    laundry = [("#e9e4d8", "#ffffff", "#b3ab9b"), ("#2b86aa", "#5fb0cf", "#1b5d78"), ("#c9434a", "#e8777a", "#8c2830"), ("#e0b32e", "#f6d667", "#a67d16")]
    blanket = [("#7b5a96", "#a586bd", "#54396d"), ("#8763a3", "#b093c8", "#5f437a")]
    for state in range(2):
        pens = []
        for index in range(8):
            cell = Image.new("RGBA", (cell_width, cell_height))
            pens.append((cell, ImageDraw.Draw(cell)))
        dug = state == 1
        # doormat
        pen = pens[0][1]
        pen.polygon([(4, 48), (66, 48), (70, 57), (0, 57)], fill="#6a5238", outline="#33241a")
        for column in range(6, 64, 4):
            pen.line((column, 50, column - 1, 55), fill="#86694a")
        if not dug:
            pen.ellipse((22, 40, 50, 55), fill="#7d6143", outline="#33241a")
            pen.line((28, 43, 42, 43), fill="#a1825d")
        else:
            pen.polygon([(44, 48), (66, 48), (58, 38), (42, 41)], fill="#a1825d", outline="#33241a")
        # laundry
        heap(pens[1][0], laundry, 5, 66, 45 if dug else 16, 5 if dug else 10)
        # potted plant
        pen = pens[2][1]
        for angle in range(205, 340, 13):
            reach = 26 + angle % 7
            tip = (36 + math.cos(math.radians(angle)) * reach, 34 + math.sin(math.radians(angle)) * reach)
            pen.line((36, 34, *tip), fill="#2f6a35", width=3)
            pen.line((36, 33, tip[0], tip[1] - 1), fill="#5fa552")
        pen.polygon([(18, 32), (54, 32), (49, 57), (23, 57)], fill="#b5552f", outline="#4d2010")
        pen.rectangle((16, 29, 56, 35), fill="#cf6d42", outline="#4d2010")
        pen.line((18, 31, 54, 31), fill="#ec9a70")
        if dug:
            for column, row in ((4, 54), (9, 56), (14, 53), (58, 55), (63, 54), (67, 56)):
                pen.ellipse((column - 3, row - 2, column + 3, row + 1), fill="#4a2f1d")
        # rug corner
        pen = pens[3][1]
        if not dug:
            pen.ellipse((9, 37, 63, 57), fill="#3f8f8c", outline="#173538")
            pen.arc((15, 41, 57, 57), 190, 350, fill="#e8cf8f")
            pen.arc((13, 38, 59, 54), 30, 150, fill="#2f6f73")
        else:
            pen.polygon([(8, 56), (64, 56), (52, 40), (30, 44)], fill="#e6ddc6", outline="#173538")
            pen.polygon([(30, 44), (52, 40), (60, 50), (34, 53)], fill="#3f8f8c", outline="#173538")
        # newspapers
        pen = pens[4][1]
        for layer in range(2 if dug else 8):
            shift, row = dice.randint(-3, 3), 52 - layer * 4
            pen.rectangle((10 + shift, row, 60 + shift, row + 4), fill="#e4e0d3", outline="#6d6a62")
        if dug:
            for column, row in ((2, 50), (54, 47), (34, 42)):
                pen.polygon([(column, row), (column + 14, row - 5), (column + 17, row + 4), (column + 3, row + 8)], fill="#f2efe5", outline="#6d6a62")
                pen.line((column + 5, row + 1, column + 12, row - 1), fill="#6d6a62")
        else:
            pen.rectangle((14, 21, 56, 24), fill="#f7f4ea", outline="#6d6a62")
            pen.line((18, 22, 30, 22), fill="#3a3834")
        # blanket
        heap(pens[5][0], blanket, 7, 64, 46 if dug else 26, 3 if dug else 5)
        # paper bag
        pen = pens[6][1]
        if not dug:
            pen.polygon([(16, 14), (56, 14), (58, 57), (14, 57)], fill="#c79a63", outline="#53381c")
            pen.polygon([(44, 14), (56, 14), (58, 57), (46, 57)], fill="#a97d49")
            pen.line([(16, 14), (22, 10), (28, 14), (34, 9), (41, 14), (48, 10), (56, 14)], fill="#53381c")
            pen.ellipse((24, 28, 40, 42), fill="#5b9a4b")
        else:
            pen.polygon([(4, 44), (48, 38), (54, 57), (6, 57)], fill="#c79a63", outline="#53381c")
            pen.ellipse((46, 38, 60, 57), fill="#7a5630", outline="#53381c")
        # crate of potatoes
        pen = pens[7][1]
        for column in ((14, 26, 38, 50, 20, 44) if not dug else (24, 44)):
            pen.ellipse((column - 6, 30 + column % 5, column + 7, 42), fill="#c69a5b", outline="#5e4220")
        for row in (38, 46):
            pen.rectangle((6, row, 64, row + 7), fill="#b8804a", outline="#4d2f16")
            pen.line((8, row + 1, 62, row + 1), fill="#dba66c")
        for column in (8, 58):
            pen.rectangle((column, 35, column + 4, 56), fill="#94612f", outline="#4d2f16")
        if dug:
            for column in (2, 66):
                pen.ellipse((column - 5, 49, column + 5, 57), fill="#c69a5b", outline="#5e4220")
        for index, (cell, _) in enumerate(pens):
            sheet.paste(cell, (index * cell_width, state * cell_height))
    return sheet


def draw_right_end(kitchen):
    """The end of the room: wall, floor and the yellow door to the hall."""
    end = Image.new("RGBA", (OPENING, HEIGHT))
    pen = ImageDraw.Draw(end)
    draw_floor(pen, OPENING)
    end = Image.fromarray((np.asarray(end) * np.array([0.68, 0.67, 0.73, 1])).astype(np.uint8), "RGBA")
    pen = ImageDraw.Draw(end)
    # the boards of the wall go on
    for left in range(0, OPENING, 40):
        end.paste(kitchen.crop((WIDTH - 40, 0, WIDTH, WALL_END + 1)), (left, 0))
    pen.rectangle((22, 37, 150, 330), fill=WHITE[2], outline=WHITE[0])
    colour, light, dark = KITCHEN_DOOR
    pen.rectangle((29, 44, 143, 330), fill=colour, outline=dark)
    for first, last in ((54, 179), (195, 320)):
        pen.rectangle((38, first, 134, last), fill=light, outline=dark)
    pen.ellipse((134, 184, 140, 190), fill="#f2c230", outline=dark)
    pen.rectangle((18, 331, 154, 338), fill="#5b3216", outline="#2a1710")
    # a sign with a coat
    pen.rectangle((64, 6, 108, 32), fill="#e6e0d2", outline="#3a2840")
    pen.polygon([(82, 11), (90, 11), (99, 17), (95, 21), (93, 28), (79, 28), (77, 21), (73, 17)], fill="#2f62a8", outline="#21457c")
    pen.line((86, 12, 86, 27), fill="#7da6dc")
    pen.rectangle((OPENING - 9, 0, OPENING, HEIGHT), fill="#2a1710")
    return end


def build_room():
    ART.mkdir(exist_ok=True)
    room, front = Image.new("RGBA", (WIDTH, HEIGHT)), Image.new("RGBA", (WIDTH, HEIGHT))
    pen, front_pen = ImageDraw.Draw(room), ImageDraw.Draw(front)
    draw_wall(pen)
    draw_floor(pen)
    draw_door(pen)
    draw_wall_things(pen)
    draw_window(room, pen)
    draw_radiator(pen)
    draw_wall_tiles(pen)
    draw_wall_cupboards(pen)
    draw_rug(pen)
    # soft contact shadows
    shade = Image.new("RGBA", room.size)
    shade_pen = ImageDraw.Draw(shade)
    for left, right, row in ((212, 306, 340), (312, 380, 343), (504, 604, 348), (740, 802, 345), (1038, 1100, 345), (802, 822, 347), (1018, 1038, 347), (1098, 1274, 354),
                             (1280, 1374, 341), (1370, 1668, 341), (1386, 1438, 346), (628, 660, 350)):
        shade_pen.ellipse((left, row - 5, right, row + 6), fill=(40, 10, 8, 110))
    room.alpha_composite(shade)
    draw_lamp(pen)
    draw_washing_machine(pen)
    draw_wicker_basket(pen)
    draw_pouf(pen)
    draw_chair(pen, 744, True)
    draw_chair(pen, 1044, False)
    draw_table(pen)
    draw_bowls(pen)
    draw_beds(pen, front_pen)
    draw_fridge(room, pen)
    draw_counter(pen)
    draw_counter_items(pen)
    draw_bar_stool(pen)
    pen.rectangle((0, 0, 12, HEIGHT), fill="#2a1710")
    kitchen = light_the_room(room)
    draw_open_cupboard(pen)
    light_the_room(room).crop((1590, 214, 1674, 336)).save(ART / "cupboard-open.png")
    wide_front = Image.new("RGBA", (WIDTH + OPENING, HEIGHT))
    wide_front.paste(light_the_room(front))
    wide_front.save(ART / "kitchen-front.png")
    draw_outside().save(ART / "outside.png")
    draw_piles().save(ART / "piles.png")
    draw_plush_duck().save(ART / "duck.png")
    wide_kitchen = Image.new("RGBA", (WIDTH + OPENING, HEIGHT))
    wide_kitchen.paste(kitchen)
    wide_kitchen.paste(draw_right_end(kitchen), (WIDTH, 0))
    wide_kitchen.save(ART / "kitchen.png")


if __name__ == "__main__":
    build_room()
    print("Room written to", ART)
