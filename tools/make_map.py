"""Draws the map from above: art/map.png for the game, and a large map.png to look at."""
import random

from PIL import Image, ImageDraw, ImageFont

from make_room import ART, PROJECT

WIDTH, HEIGHT = 464, 216
INK, PAPER, WALL = "#241a2a", "#fff3d0", "#5c2210"
GRASS, ROAD, PAVEMENT = "#82964c", "#6d6e77", "#c4bdb0"
LEAVES = ["#b9851e", "#d9a520", "#f0c93f", "#c7672a"]
SPRUCE = ["#24391f", "#2f4a28", "#3d5e33"]
dice = random.Random(5)
font = ImageFont.truetype(PROJECT / "fonts/PressStart2P.ttf", 8)


def label(pen, middle, top, text, colour=INK, plate=None):
    for number, line in enumerate(text.split("\n")):
        left, row = middle - len(line) * 4, top + number * 9
        if plate:
            pen.rectangle((left - 2, row - 2, left + len(line) * 8, row + 8), fill=plate)
        pen.text((left, row), line, font=font, fill=colour)


def tree(pen, middle, row, shades, size=6):
    pen.ellipse((middle - size, row - size, middle + size, row + size), fill=shades[0])
    pen.ellipse((middle - size + 1, row - size, middle + size - 2, row + size - 3), fill=shades[1])
    pen.ellipse((middle - size // 2, row - size + 1, middle + 1, row - 1), fill=shades[2])


def door(pen, box, colour):
    pen.rectangle(box, fill=colour, outline="#fbf6e6")


def draw_ground(pen):
    pen.rectangle((0, 0, WIDTH, HEIGHT), fill=GRASS)
    for _ in range(700):
        left, row = dice.randrange(WIDTH), dice.randrange(HEIGHT)
        pen.line((left, row, left + dice.randrange(1, 3), row), fill=dice.choice(["#96a95c", "#6f8240", LEAVES[1]]))
    # pavement and road in front of the house
    pen.rectangle((172, 119, WIDTH, 138), fill=PAVEMENT, outline="#8f8a82")
    pen.rectangle((0, 139, WIDTH, 159), fill=ROAD)
    for left in range(4, WIDTH, 18):
        pen.line((left, 149, left + 8, 149), fill="#d8d5cc")
    for left in range(236, 262, 5):
        pen.rectangle((left, 140, left + 2, 158), fill="#e8e5dc")
    # neighbours beside the house, and across the road
    for left, colour in ((346, "#dfc07a"), (384, "#7fa1a8"), (422, "#d98a5f")):
        pen.rectangle((left, 74, left + 28, 100), fill=colour, outline=INK)
        pen.rectangle((left - 2, 72, left + 30, 86), fill="#4d4456", outline=INK)
        pen.rectangle((left + 11, 101, left + 16, 118), fill=PAVEMENT)
    for left in range(340, WIDTH, 5):
        pen.ellipse((left, 106, left + 6, 112), fill=dice.choice(SPRUCE[1:]))
    for left in range(4, 330, 4):
        pen.rectangle((left, 164, left + 2, 168), fill="#a5683f")
    for middle, row in ((20, 184), (60, 192), (96, 180), (140, 194), (178, 182), (210, 194), (296, 184), (322, 196)):
        tree(pen, middle, row, LEAVES[0:3])
    pen.rectangle((232, 176, 270, 202), fill="#c9584a", outline=INK)
    pen.rectangle((230, 174, 272, 188), fill="#4d4456", outline=INK)


def draw_yard(pen):
    for left in range(4, 184, 4):
        pen.rectangle((left, 4, left + 2, 8), fill="#f5f5f3")
    # the hedge with its hole, the mud, and trees
    for row in range(8, 114, 5):
        pen.ellipse((24, row, 33, row + 8), fill=dice.choice(SPRUCE))
    pen.rectangle((24, 36, 34, 48), fill="#4a3020")
    pen.ellipse((9, 37, 22, 48), fill="#4a3020")
    for middle, row in ((10, 20), (12, 66), (10, 96), (46, 20), (54, 74), (48, 100), (172, 26)):
        tree(pen, middle, row, LEAVES[0:3])
    for middle in (46, 54, 62, 70):
        pen.ellipse((middle - 3, 48, middle + 3, 53), fill=LEAVES[3])
    pen.rectangle((78, 48, 104, 55), fill="#a57a52", outline="#5b3c22")
    label(pen, 112, 18, "YARD", PAPER, INK)


def draw_house(pen):
    pen.rectangle((78, 56, 334, 118), fill=WALL)
    planks = {"#a63f2f": "#8c3125", "#ba8059": "#a56d48", "#a56d48": "#8f5b3a", "#b9d3d4": "#a3c0c2"}
    for left, right, floor in ((81, 178, "#a63f2f"), (182, 222, "#ba8059"), (226, 272, "#a56d48"), (276, 331, "#b9d3d4")):
        pen.rectangle((left, 59, right, 115), fill=floor)
        for row in range(66, 115, 8):
            pen.line((left, row, right, row), fill=planks[floor])
    # the kitchen looks at the yard, the other rooms at the street
    for left, right, row in ((104, 118, 56), (229, 249, 115), (300, 308, 115)):
        pen.rectangle((left, row, right, row + 3), fill="#a9dcec", outline="#fbf6e6")
    # kitchen: the washing machine, the table, the beds, the fridge and the worktop
    pen.rectangle((93, 60, 99, 67), fill="#f5f5f3", outline=INK)
    pen.rectangle((122, 62, 137, 70), fill="#cc884c", outline=INK)
    pen.rectangle((125, 62, 134, 70), fill="#c9434a")
    for left in (142, 149):
        pen.ellipse((left, 61, left + 6, 67), fill="#2f6f93", outline=INK)
    pen.rectangle((156, 60, 160, 68), fill="#cfd4dc", outline=INK)
    pen.rectangle((161, 60, 173, 67), fill="#dea066", outline=INK)
    # hall, living room and bathroom
    pen.rectangle((194, 112, 203, 114), fill="#2f62a8")
    pen.rectangle((213, 109, 220, 114), fill="#cc884c", outline=INK)
    pen.rectangle((229, 110, 249, 114), fill="#3f7f86", outline=INK)
    pen.rectangle((230, 98, 248, 104), fill="#8c3036", outline="#e8c98f")
    pen.rounded_rectangle((253, 106, 262, 114), 2, fill="#94709c", outline=INK)
    pen.rectangle((264, 110, 271, 114), fill="#7a4526", outline=INK)
    pen.rectangle((292, 109, 298, 114), fill="#fbfaf6", outline=INK)
    pen.rounded_rectangle((319, 95, 330, 114), 3, fill="#fbfaf6", outline=INK)
    pen.rectangle((322, 99, 327, 110), fill="#8fc7e0")
    # doors
    door(pen, (84, 56, 91, 59), "#e8edf5")
    door(pen, (184, 115, 191, 118), "#b5482f")
    door(pen, (178, 82, 182, 92), "#e0aa30")
    door(pen, (222, 82, 226, 92), "#7b4f94")
    door(pen, (272, 82, 276, 92), "#4f8f96")
    label(pen, 130, 102, "KITCHEN", PAPER, INK)
    for middle, text in ((202, "HALL"), (249, "LIVING"), (304, "BATH")):
        label(pen, middle, 64, text, PAPER, INK)


def draw_far_places(pen):
    # the bus stop, and where the two buses go
    pen.rectangle((398, 120, 424, 124), fill="#2f6f73", outline=INK)
    for row in range(140, 170, 5):
        pen.rectangle((404, row, 406, row + 2), fill="#ff9a5c")
    line = [(418, row) for row in range(140, 150, 5)] + [(column, 149) for column in range(418, 460, 5)] + [(458, row) for row in range(149, 44, -5)]
    for left, row in line:
        pen.rectangle((left, row, left + 2, row + 2), fill="#8fe07a")
    label(pen, 382, 146, "BUS", PAPER, INK)
    # the groomer
    pen.rectangle((342, 170, 454, 214), fill="#8f4152")
    pen.rectangle((345, 173, 451, 211), fill="#f3cdd0")
    for left in range(345, 451, 12):
        for row in range(179, 211, 12):
            pen.rectangle((left, row, min(451, left + 5), min(211, row + 5)), fill="#dff0ec")
    pen.rounded_rectangle((408, 175, 427, 183), 3, fill="#8fc7e0", outline=INK)
    pen.rectangle((372, 174, 382, 178), fill="#c48a5b", outline=INK)
    pen.rectangle((438, 175, 448, 182), fill="#7b4f94", outline=INK)
    door(pen, (346, 170, 353, 173), "#4f8f96")
    label(pen, 398, 201, "GROOMER", PAPER, INK)
    # the forest
    pen.rectangle((190, 3, 460, 46), fill="#3d5e33", outline=INK)
    for _ in range(80):
        column, row = dice.randrange(197, 454), dice.choice([dice.randrange(8, 13), dice.randrange(36, 41)])
        tree(pen, column, row, SPRUCE, 5)
    pen.rectangle((194, 18, 456, 30), fill="#7a5a36")
    for left in (400, 415, 431, 443):
        pen.rectangle((left, 5, left + 4, 44), fill="#6fb0c8")
    pen.ellipse((197, 15, 224, 33), fill="#82964c")
    label(pen, 312, 34, "FOREST", PAPER, INK)


if __name__ == "__main__":
    picture = Image.new("RGB", (WIDTH, HEIGHT))
    pen = ImageDraw.Draw(picture)
    pen.fontmode = "1"
    for draw in (draw_ground, draw_yard, draw_house, draw_far_places):
        draw(pen)
    label(pen, 206, 146, "STREET", PAPER, INK)
    picture.save(ART / "map.png")
    picture.resize((WIDTH * 4, HEIGHT * 4), Image.NEAREST).save(PROJECT / "map.png")
    print("Map written to", PROJECT / "map.png")
