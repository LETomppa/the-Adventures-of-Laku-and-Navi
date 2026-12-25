"""Draws the living room window, the street behind it and everybody who walks past."""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw

from make_room import PINE, WHITE, box, draw_wood
from pixel_tools import pixelate

PROJECT = Path(__file__).resolve().parent.parent
ART = PROJECT / "art"
WIDTH, HEIGHT = 1100, 400
ROOM_HEIGHT, FLOOR = 460, 408
GLASS = (300, 96, 800, 338)
PAVEMENT, ROAD, LAWN = 260, 284, 316
OUTLINE = "#2a1c26"
SKIN, SKIN_SHADE = "#f0c49c", "#d49a72"
dice = random.Random(11)

# People are drawn four times larger and then shrunk to clean pixels.
DETAIL = 4
CELL_WIDTH, CELL_HEIGHT, GROUND = 72, 100, 96
WALK_FRAMES = 8


def shrink(image):
    """Every small pixel takes the most common colour of the block it covers."""
    pixels = np.asarray(image)
    rows, columns = pixels.shape[0] // DETAIL, pixels.shape[1] // DETAIL
    blocks = pixels.reshape(rows, DETAIL, columns, DETAIL, 4).transpose(0, 2, 1, 3, 4).reshape(-1, DETAIL ** 2, 4)
    colours, index = np.unique(blocks.reshape(-1, 4), axis=0, return_inverse=True)
    index = index.reshape(-1, DETAIL ** 2)
    votes = np.stack([(index == choice).sum(1) for choice in range(len(colours))], 1)
    votes[:, colours[:, 3] == 0] += 1
    small = colours[votes.argmax(1)].reshape(rows, columns, 4).copy()
    solid = np.pad(small[..., 3] > 0, 1)
    touching = solid[2:, 1:-1] | solid[:-2, 1:-1] | solid[1:-1, 2:] | solid[1:-1, :-2]
    small[touching & (small[..., 3] == 0)] = (*ImageColor.getrgb(OUTLINE), 255)
    return Image.fromarray(small.astype(np.uint8), "RGBA")


class Figure:
    """A drawing board whose origin is the ground between the feet."""

    def __init__(self, lift=0.0):
        self.image = Image.new("RGBA", (CELL_WIDTH * DETAIL, CELL_HEIGHT * DETAIL))
        self.pen = ImageDraw.Draw(self.image)
        self.lift = lift

    def spot(self, point):
        return (CELL_WIDTH / 2 + point[0]) * DETAIL, (GROUND + point[1] + self.lift) * DETAIL

    def shape(self, points, colour):
        self.pen.polygon([self.spot(point) for point in points], fill=colour)

    def oval(self, left, top, right, bottom, colour):
        self.pen.ellipse((*self.spot((left, top)), *self.spot((right, bottom))), fill=colour)

    def limb(self, points, width, colour):
        spots = [self.spot(point) for point in points]
        self.pen.line(spots, fill=colour, width=round(width * DETAIL), joint="curve")
        reach = width * DETAIL / 2
        for across, down in spots:
            self.pen.ellipse((across - reach, down - reach, across + reach, down + reach), fill=colour)


def swing(start, angle, length):
    return start[0] + math.sin(angle) * length, start[1] + math.cos(angle) * length


def draw_leg(figure, hip, moment, look, colour):
    stride = 0.12 if IS_WAITING else look["stride"]
    thigh = math.sin(moment) * stride
    bend = 0.12 + max(0.0, math.cos(moment)) * stride * 1.5
    knee = swing(hip, thigh, look["leg"] / 2)
    ankle = swing(knee, thigh - bend, look["leg"] / 2)
    figure.limb([hip, knee, ankle], look["leg_width"], colour)
    figure.limb([ankle, (ankle[0] + 4, ankle[1] + 0.6)], 3.6, look["shoes"])


def draw_arm(figure, shoulder, angle, bend, look, sleeve, hand=SKIN):
    elbow = swing(shoulder, angle, look["arm"] / 2)
    wrist = swing(elbow, angle + bend, look["arm"] / 2)
    figure.limb([shoulder, elbow, wrist], look["arm_width"], sleeve)
    figure.oval(wrist[0] - 2.2, wrist[1] - 2.2, wrist[0] + 2.2, wrist[1] + 2.2, hand)
    return wrist


def draw_head(figure, x, y, size):
    """A face in profile, looking right."""
    figure.oval(x - size, y - size, x + size, y + size, SKIN)
    figure.oval(x + size * 0.7, y - 1, x + size + 2.4, y + 2.4, SKIN)
    figure.shape([(x - size * 0.7, y + size * 0.6), (x + size * 0.7, y + size * 0.6), (x + size * 0.3, y + size + 1), (x - size * 0.4, y + size + 1)], SKIN_SHADE)
    figure.shape([(x + size * 0.45, y - 2.5), (x + size * 0.45 + 1.6, y - 2.5), (x + size * 0.45 + 1.6, y + 0.2), (x + size * 0.45, y + 0.2)], OUTLINE)


BODY = {"leg": 31, "leg_width": 6, "arm": 25, "arm_width": 5, "stride": 0.48, "shoes": "#33272a"}


# Somebody who stands and waits: small steps, calm arms.
IS_WAITING = False


def pose_arms(frame, moment, stride=0.6):
    """Angles of the far and the near arm. The last two frames are startled and waving."""
    if frame == WALK_FRAMES:
        return (2.2, 0.5), (3.9, -0.4)
    if frame == WALK_FRAMES + 1:
        return (0.05, 0.2), (3.5, -0.5)
    if IS_WAITING:
        return (0.16, 0.3), (-0.06, 0.25)
    return (math.sin(moment) * stride, 0.35), (-math.sin(moment) * stride, 0.35)


def draw_postman(frame, moment, is_disguised=False):
    figure, look = Figure(abs(math.sin(moment)) * 1.2), {**BODY}
    blue, dark, light = "#2f62a8", "#21457c", "#5d92d6"
    far, near = pose_arms(frame, moment)
    draw_arm(figure, (1, -56), *far, look, dark)
    draw_leg(figure, (1, -32), moment + math.pi, look, "#262f45")
    draw_leg(figure, (-1, -32), moment, look, "#35415e")
    figure.shape([(-7, -59), (6, -59), (8, -45), (7, -29), (-8, -29), (-8, -45)], blue)
    figure.shape([(-7, -59), (-3, -59), (-4, -29), (-8, -29), (-8, -45)], dark)
    figure.shape([(-8, -45), (8, -45), (8, -42), (-8, -42)], "#f2c230")
    # the bag is the thing to look for
    figure.limb([(4, -58), (-9, -38)], 1.8, "#5b3216")
    figure.shape([(-19, -41), (-4, -41), (-3, -24), (-20, -24)], "#a4622b")
    figure.shape([(-19, -41), (-4, -41), (-5, -34), (-18, -34)], "#c98343")
    figure.shape([(-17, -46), (-9, -46), (-9, -41), (-17, -41)], "#fbf6e6")
    figure.shape([(-12, -44), (-6, -44), (-6, -41), (-12, -41)], "#dfe7ee")
    draw_arm(figure, (-1, -56), *near, look, light if frame >= WALK_FRAMES else blue)
    draw_head(figure, 1, -68, 7.5)
    figure.shape([(5, -66), (11, -66), (12, -62.5), (4, -63)], "#4a2a18")
    if is_disguised:
        return draw_scarf(figure, 1, -68)
    figure.shape([(-7, -70), (-7, -76), (-3, -79), (5, -79), (9, -75), (9, -70)], dark)
    figure.shape([(5, -73), (14, -71), (14, -69), (5, -70)], "#182c50")
    figure.shape([(-7, -73), (9, -73), (9, -71), (-7, -71)], "#f2c230")
    return figure


def draw_scarf(figure, x, y):
    """The headscarf of Grandma, on whoever wears it."""
    figure.shape([(x + 4, y - 9), (x - 3, y - 10), (x - 9, y - 4), (x - 9, y + 5), (x - 4, y + 9), (x + 3, y + 8), (x - 1, y + 4), (x - 1, y - 3), (x + 5, y - 6)], "#c9434a")
    for across, down in ((-5, -6), (-6, 0), (-4, 5), (0, -8)):
        figure.oval(x + across - 1, y + down - 1, x + across + 1, y + down + 1, "#fbe3d0")
    figure.shape([(x + 1, y + 7), (x + 6, y + 9), (x + 4, y + 12), (x - 1, y + 9)], "#a32f3a")
    return figure


def draw_grandma(frame, moment):
    look = {**BODY, "leg": 24, "leg_width": 5, "arm": 22, "stride": 0.3, "shoes": "#5b3a4a"}
    figure = Figure(abs(math.sin(moment)) * 0.8)
    coat, dark, light = "#7b4f94", "#5c3873", "#9d70b5"
    far, near = pose_arms(frame, moment, 0.25)
    # a stick in the far hand
    hand = draw_arm(figure, (4, -47), 0.75 + far[0] * 0.3 if frame < WALK_FRAMES else far[0], 0.5, look, dark)
    if frame != WALK_FRAMES:
        figure.limb([(hand[0], hand[1] - 1), (hand[0] + 2 + math.sin(moment) * 2, -1)], 1.8, "#6b4022")
    draw_leg(figure, (1, -25), moment + math.pi, look, "#c9a08c")
    draw_leg(figure, (-2, -25), moment, look, "#e0b8a2")
    figure.shape([(-6, -50), (4, -50), (8, -38), (10, -14), (-12, -14), (-10, -38)], coat)
    figure.shape([(-6, -50), (-2, -50), (-5, -14), (-12, -14), (-10, -38)], dark)
    for down in (-42, -34, -26):
        figure.oval(5, down - 1.3, 7.6, down + 1.3, "#f2c230")
    wrist = draw_arm(figure, (-3, -47), *near, look, light if frame >= WALK_FRAMES else coat)
    if frame < WALK_FRAMES:
        figure.limb([(wrist[0], wrist[1]), (wrist[0], wrist[1] + 5)], 1.4, "#3a2a20")
        figure.shape([(wrist[0] - 6, wrist[1] + 4), (wrist[0] + 6, wrist[1] + 4), (wrist[0] + 7, wrist[1] + 13), (wrist[0] - 7, wrist[1] + 13)], "#3f7a6b")
    draw_head(figure, 2, -58, 7.2)
    figure.shape([(3, -65), (8, -63), (8, -60), (3, -61)], "#e9e6ea")
    draw_scarf(figure, 2, -58)
    # round glasses, lost while she waits for help
    if not IS_WAITING:
        figure.oval(4, -61, 9, -56, "#4b5260")
        figure.oval(5, -60, 8, -57, "#dff1f4")
    return figure


def draw_jogger(frame, moment):
    look = {**BODY, "stride": 0.85, "leg_width": 5, "arm": 23, "arm_width": 4.4, "shoes": "#f4f1e8"}
    figure = Figure(-abs(math.cos(moment)) * 3)
    shirt, dark = "#4aa36b", "#357c50"
    far, near = pose_arms(frame, moment, 0.9)
    bend = 1.4 if frame < WALK_FRAMES else 0
    draw_arm(figure, (2, -55), far[0], far[1] + bend, look, SKIN_SHADE)
    draw_leg(figure, (1, -32), moment + math.pi, look, "#3b3446")
    draw_leg(figure, (-1, -32), moment, look, "#544a63")
    figure.shape([(-5, -58), (7, -58), (7, -44), (5, -30), (-7, -30), (-7, -44)], shirt)
    figure.shape([(-5, -58), (-1, -58), (-3, -30), (-7, -30), (-7, -44)], dark)
    draw_arm(figure, (0, -55), near[0], near[1] + bend, look, SKIN)
    draw_head(figure, 4, -67, 7.2)
    figure.shape([(-3, -66), (-4, -72), (1, -76), (7, -75), (10, -71), (1, -71), (0, -64)], "#8a4b22")
    tail = math.sin(moment * 2) * 2
    figure.limb([(-3, -71), (-9, -70 + tail), (-12, -64 + tail)], 3.6, "#8a4b22")
    figure.shape([(-3, -72), (10, -72), (10, -70), (-3, -70)], "#f4f1e8")
    return figure


def draw_child(frame, moment):
    look = {**BODY, "leg": 18, "leg_width": 5, "arm": 15, "arm_width": 4.4, "stride": 0.6, "shoes": "#c9434a"}
    figure = Figure(-abs(math.sin(moment)) * 1.5)
    coat, dark = "#f2c230", "#cf9a1c"
    far, near = pose_arms(frame, moment)
    hand = draw_arm(figure, (2, -33), 2.6, 0.2, look, dark)
    sway = math.sin(moment) * 1.5
    figure.limb([hand, (hand[0] - 2 + sway, hand[1] - 12), (hand[0] - 3 + sway, hand[1] - 24)], 0.9, "#fbf6e6")
    figure.oval(hand[0] - 11 + sway, hand[1] - 45, hand[0] + 5 + sway, hand[1] - 25, "#d9413f")
    figure.oval(hand[0] - 8 + sway, hand[1] - 42, hand[0] - 4 + sway, hand[1] - 36, "#f59a8f")
    draw_leg(figure, (1, -19), moment + math.pi, look, "#2f4a6e")
    draw_leg(figure, (-1, -19), moment, look, "#3f6494")
    figure.shape([(-5, -36), (5, -36), (8, -16), (-8, -16)], coat)
    figure.shape([(-5, -36), (-1, -36), (-3, -16), (-8, -16)], dark)
    draw_arm(figure, (-1, -33), *near, look, coat)
    draw_head(figure, 1, -44, 7.4)
    figure.shape([(-7, -43), (-7, -49), (-3, -53), (4, -53), (8, -49), (8, -47), (-2, -46), (-3, -42)], "#2b86aa")
    figure.oval(-2, -57, 3, -52, "#fbf6e6")
    return figure


PEOPLE = {
    "postman": draw_postman,
    "sneaky-postman": lambda frame, moment: draw_postman(frame, moment, is_disguised=True),
    "grandma": draw_grandma,
    "jogger": draw_jogger,
    "child": draw_child,
}


def draw_people():
    for name, draw in PEOPLE.items():
        strip = Image.new("RGBA", (CELL_WIDTH * (WALK_FRAMES + 2), CELL_HEIGHT))
        for frame in range(WALK_FRAMES + 2):
            moment = frame / WALK_FRAMES * math.tau if frame < WALK_FRAMES else 0.25
            strip.paste(shrink(draw(frame, moment).image), (frame * CELL_WIDTH, 0))
        strip.save(ART / "street" / f"{name}.png")


def brown_dog_frames(width):
    """The approved walk of a real dog, smaller and in chocolate brown."""
    walk = Image.open(PROJECT / "sprites/logan/walk.png").convert("RGBA")
    ramp = ["#24130e", "#3d2016", "#5a3020", "#7a452c", "#99603d", "#b98054"]
    shades = np.array([ImageColor.getrgb(colour) for colour in ramp], float)
    pictures = []
    for left in range(0, walk.width, 108):
        pixels = np.asarray(walk.crop((left, 0, left + 108, walk.height)), float).copy()
        light = pixels[..., :3] @ [0.3, 0.59, 0.11] / 255
        is_red = pixels[..., 0] - pixels[..., 1] > 75
        place = light ** 1.5 * (len(ramp) - 1)
        low = np.floor(place).astype(int).clip(0, len(ramp) - 2)
        pixels[..., :3] = np.where(is_red[..., None], pixels[..., :3], shades[low] + (shades[low + 1] - shades[low]) * (place - low)[..., None])
        size = (width, round(walk.height * width / 108))
        pictures.append(pixelate(Image.fromarray(pixels.astype(np.uint8), "RGBA"), size, ramp + ["#e0747c"], "#1c0f0c", 90))
    return pictures


def draw_other_dog():
    pictures = brown_dog_frames(48)
    strip = Image.new("RGBA", (48 * len(pictures), pictures[0].height))
    for frame, picture in enumerate(pictures):
        strip.paste(picture, (frame * 48, 0))
    strip.save(ART / "street/other-dog.png")


def draw_street():
    street = Image.new("RGBA", (WIDTH, HEIGHT), "#bfd6dc")
    pen = ImageDraw.Draw(street)
    for row in range(96, 200):
        pen.line((0, row, WIDTH, row), fill=("#a9cbd8", "#b6d3dc", "#c6dcdf", "#d5e4e1")[min(3, (row - 96) // 22)])
    for left, top in ((330, 122), (505, 142), (668, 118)):
        for shift, size in ((0, 14), (14, 22), (32, 15)):
            pen.ellipse((left + shift, top - size // 2, left + shift + size * 2, top + size // 2), fill="#eef3ef")
    # a house across the street
    pen.rectangle((436, 150, 520, 230), fill="#c9584a", outline="#7a2f28")
    for row in range(155, 230, 5):
        pen.line((437, row, 519, row), fill="#b84c40")
    pen.polygon([(426, 152), (452, 122), (504, 122), (530, 152)], fill="#4d4552", outline="#2f2a35")
    pen.rectangle((492, 112, 502, 128), fill="#8c3f36", outline="#5c2822")
    for left in (450, 486):
        pen.rectangle((left, 164, left + 20, 186), fill="#fbf6e6", outline="#7a2f28")
        pen.rectangle((left + 3, 167, left + 17, 183), fill="#8fb4c4")
        pen.line((left + 10, 167, left + 10, 183), fill="#fbf6e6", width=2)
    for index in range(2400):
        left = dice.randrange(290, 810)
        if 424 < left < 522:
            continue
        crown = abs(((left + 20) % 118) - 59) * 0.7
        row, size = round(218 - dice.random() * (84 - crown)), dice.randrange(6, 14)
        pen.ellipse((left, row, left + size, row + size), fill=["#8a6420", "#b9851e", "#d9a520", "#f0c93f"][min(3, index // 620)])
    pen.rectangle((0, 204, WIDTH, 246), fill="#a5683f")
    for left in range(0, WIDTH, 8):
        pen.line((left, 204, left, 246), fill="#7a4a2a")
        pen.line((left + 1, 204, left + 1, 246), fill="#bb7d50")
    pen.rectangle((0, 202, WIDTH, 206), fill="#c48a5b", outline="#7a4a2a")
    pen.rectangle((0, 246, WIDTH, PAVEMENT), fill="#8f9a5a")
    for _ in range(260):
        left, row = dice.randrange(WIDTH), dice.randrange(247, PAVEMENT - 1)
        pen.line((left, row, left + 2, row), fill=dice.choice(["#d9a520", "#a8b06b", "#c77a24", "#7c874b"]))
    pen.rectangle((0, PAVEMENT, WIDTH, ROAD), fill="#bdb7ad")
    for left in range(0, WIDTH, 24):
        pen.line((left + 5, PAVEMENT, left, ROAD), fill="#a8a298")
    pen.line((0, PAVEMENT, WIDTH, PAVEMENT), fill="#d3cdc2")
    pen.rectangle((0, ROAD - 2, WIDTH, ROAD), fill="#e4dfd4")
    pen.rectangle((0, ROAD + 1, WIDTH, LAWN), fill="#6d6e77")
    for _ in range(420):
        left, row = dice.randrange(WIDTH), dice.randrange(ROAD + 2, LAWN)
        pen.point((left, row), fill=dice.choice(["#7c7d86", "#5f606a"]))
    # the crossing in front of our house
    for stripe in range(6):
        left = 506 + stripe * 16
        pen.polygon([(left, ROAD + 3), (left + 9, ROAD + 3), (left + 8 + (stripe - 2) * 1.2, LAWN - 2), (left - 2 + (stripe - 2) * 1.2, LAWN - 2)], fill="#eceae4")
    pen.rectangle((0, LAWN, WIDTH, HEIGHT), fill="#7f9150")
    pen.line((0, LAWN, WIDTH, LAWN), fill="#a9a49a", width=2)
    for _ in range(520):
        left, row = dice.randrange(WIDTH), dice.randrange(LAWN + 2, 340)
        pen.line((left, row, left + dice.randrange(1, 3), row), fill=dice.choice(["#d9a520", "#93a561", "#6c7d43", "#c77a24"]))
    return street


def draw_street_things():
    things = Image.new("RGBA", (WIDTH, HEIGHT))
    pen = ImageDraw.Draw(things)
    ground = PAVEMENT + 6
    for middle, half in ((372, 30), (482, 34), (628, 30), (742, 12)):
        pen.ellipse((middle - half, ground - 4, middle + half, ground + 3), fill="#8f8a82")
    pen.rectangle((346, 222, 398, 262), fill="#4d535c", outline="#23292f")
    pen.rectangle((350, 226, 394, 258), fill="#2f6f73")
    pen.ellipse((363, 229, 381, 247), fill="#f1c84a")
    pen.rectangle((356, 250, 388, 251), fill="#fbf6e6")
    pen.rectangle((361, 254, 383, 255), fill="#fbf6e6")
    for post in (349, 392):
        pen.rectangle((post, 262, post + 3, ground), fill="#33383f")
    for index in range(230):
        reach, turn = dice.random() ** 0.5, dice.random() * math.tau
        across, down = 482 + math.cos(turn) * 27 * reach, 247 + math.sin(turn) * 17 * reach
        size = dice.randrange(4, 8)
        shade = ["#2c4a2a", "#3b6335", "#4f7e42", "#6b9a50"][min(3, index // 60)]
        pen.ellipse((across - size / 2, down - size / 2, across + size / 2, down + size / 2), fill=shade)
    for left, colour, light, dark in ((602, "#4c8a4f", "#6fae6c", "#33633a"), (629, "#4a5f86", "#6f86b0", "#334263")):
        pen.polygon([(left, 230), (left + 25, 230), (left + 23, ground), (left + 2, ground)], fill=colour, outline=OUTLINE)
        pen.line((left + 5, 233, left + 6, ground - 3), fill=light, width=2)
        pen.line((left + 20, 233, left + 19, ground - 3), fill=dark, width=2)
        pen.rectangle((left - 1, 222, left + 26, 230), fill=light, outline=OUTLINE)
        pen.ellipse((left + 1, ground - 5, left + 7, ground + 1), fill="#23292f")
    # a street lamp
    pen.rectangle((740, 128, 743, ground), fill="#3a4048", outline="#23292f")
    pen.rectangle((737, 252, 746, ground), fill="#3a4048", outline="#23292f")
    pen.rectangle((722, 126, 743, 129), fill="#3a4048", outline="#23292f")
    pen.polygon([(716, 130), (732, 130), (735, 137), (713, 137)], fill="#f7e6a6", outline="#23292f")
    return things


def draw_bus():
    bus = Image.new("RGBA", (440, 132))
    pen = ImageDraw.Draw(bus)
    pen.rounded_rectangle((0, 2, 439, 114), 9, fill="#e2673a", outline="#5c2210", width=2)
    pen.rectangle((3, 8, 436, 12), fill="#f28a58")
    pen.rectangle((2, 70, 437, 78), fill="#fbf0dc")
    pen.rectangle((2, 100, 437, 113), fill="#a8401f")
    for number, left in enumerate(range(14, 390, 51)):
        is_door = number in (2, 5)
        bottom = 108 if is_door else 62
        pen.rectangle((left, 20, left + 42, bottom), fill="#2f3d4b", outline="#1b232b", width=2)
        pen.polygon([(left + 6, 22), (left + 18, 22), (left + 6, 44)], fill="#5e7a8c")
        if is_door:
            pen.line((left + 21, 20, left + 21, bottom), fill="#1b232b", width=2)
        elif number in (0, 3, 4, 7):
            shade = ("#9a6a4c", "#c08a64")[number % 2]
            pen.ellipse((left + 15, 32, left + 29, 48), fill=shade)
            pen.rectangle((left + 11, 47, left + 33, 60), fill=("#4aa36b", "#c9b04a", "#2b86aa", "#7b4f94")[number // 2])
    pen.rectangle((428, 82, 438, 90), fill="#fff0a8")
    pen.rectangle((1, 82, 7, 90), fill="#c9302c")
    for middle in (62, 378):
        pen.ellipse((middle - 20, 92, middle + 20, 131), fill="#1f1c22", outline="#100e12")
        pen.ellipse((middle - 10, 102, middle + 10, 121), fill="#9aa1ab", outline="#4b5260")
        pen.ellipse((middle - 3, 109, middle + 3, 114), fill="#4b5260")
    return bus


def draw_curtain(pen, left, folds, direction):
    for fold in range(folds):
        edge = left + fold * 11 * direction
        start, end = sorted((edge, edge + 11 * direction))
        bottom = 336 - (folds - fold) % 2 * 3
        pen.rectangle((start, 92, end, bottom), fill=("#e3a72f", "#d18f22")[fold % 2])
        pen.line((start, 92, start, bottom), fill="#a86b16")
        for row in range(102, 328, 18):
            pen.rectangle((start + 3, row, start + 7, row + 5), fill="#f4cf69")


def draw_floor(pen):
    """Broad boards, and the rug under the window where the old dog sleeps."""
    pen.rectangle((0, FLOOR - 7, WIDTH, FLOOR), fill=PINE[1], outline="#3a1f12")
    pen.rectangle((0, FLOOR + 1, WIDTH, ROOM_HEIGHT), fill="#8f5b3a")
    for number, row in enumerate((FLOOR + 1, FLOOR + 11, FLOOR + 24, FLOOR + 40)):
        pen.line((0, row, WIDTH, row), fill="#6b3f26")
        pen.line((0, row + 1, WIDTH, row + 1), fill="#a56d48")
        for seam in range(number * 53 % 120, WIDTH, 150):
            pen.line((seam, row, seam, row + 9 + number * 3), fill="#6b3f26")
    pen.rectangle((276, FLOOR + 3, 824, FLOOR + 6), fill="#6b3f26")
    pen.polygon([(450, 424), (690, 424), (704, 454), (436, 454)], fill="#8c3036", outline="#4d1a20")
    pen.polygon([(457, 427), (683, 427), (693, 451), (447, 451)], outline="#e8c98f")
    for middle in range(476, 680, 32):
        pen.polygon([(middle - 9, 439), (middle, 434), (middle + 9, 439), (middle, 444)], fill="#e8c98f")
    for row in range(425, 454, 3):
        lean = round((row - 424) * 14 / 30)
        pen.line((446 - lean, row, 449 - lean, row), fill="#e8d9b8")
        pen.line((691 + lean, row, 694 + lean, row), fill="#e8d9b8")


def draw_living_room():
    room = Image.new("RGBA", (WIDTH, ROOM_HEIGHT))
    pen = ImageDraw.Draw(room)
    for left in range(0, WIDTH, 20):
        base = dice.choice(PINE[2:4] + ["#b16b36"])
        draw_wood(pen, left, 0, left + 19, FLOOR, base, "#985628", 1)
        pen.line((left, 0, left, FLOOR), fill=PINE[1])
    draw_floor(pen)
    left, top, right, bottom = GLASS
    box(pen, left - 9, top - 9, right + 9, bottom, WHITE[2:5], WHITE[0])
    room.paste((0, 0, 0, 0), (left, top, right + 1, bottom + 1))
    pen.rectangle((left, top, right, top + 5), fill=WHITE[4], outline=WHITE[1])
    pen.rectangle((left - 40, 84, right + 40, 89), fill="#7a4526", outline="#3a1f12")
    for end in (left - 44, right + 44):
        pen.ellipse((end - 5, 81, end + 5, 92), fill="#a8622f", outline="#3a1f12")
    draw_curtain(pen, left - 30, 6, 1)
    draw_curtain(pen, right + 30, 6, -1)
    # the low sill for front paws
    pen.rectangle((left - 34, 338, right + 34, 346), fill="#fbfaf6", outline=WHITE[0])
    pen.rectangle((left - 34, 346, right + 34, 353), fill=WHITE[2], outline=WHITE[0])
    # the window seat
    pen.rectangle((left - 24, 370, right + 24, FLOOR + 2), fill=PINE[2], outline="#3a1f12")
    for edge in range(left - 24, right + 24, 61):
        pen.rectangle((edge + 5, 377, edge + 56, 402), fill=PINE[3], outline=PINE[1])
    pen.rounded_rectangle((left - 28, 353, right + 28, 372), 5, fill="#3f7f86", outline="#1f454b")
    pen.rectangle((left - 25, 354, right + 25, 360), fill="#56999d")
    for edge in range(left - 14, right + 20, 26):
        pen.line((edge, 355, edge - 5, 370), fill="#6fb0b0")
    pen.line((left - 25, 371, right + 25, 371), fill="#2c5f66")
    # pictures of the family on the wall
    for middle, name, height in ((216, "laku", 206), (884, "navi", 206), (962, "logan", 250)):
        portrait = Image.open(PROJECT / f"sprites/{name}/portrait.png").convert("RGBA")
        pen.rectangle((middle - 33, height - 34, middle + 33, height + 34), fill="#5b3216", outline="#2a1710")
        pen.rectangle((middle - 28, height - 29, middle + 28, height + 29), fill="#7fb0a4")
        face = portrait.crop(portrait.getbbox())
        face = face.crop((max(0, (face.width - 56) // 2), 0, max(0, (face.width - 56) // 2) + min(56, face.width), min(58, face.height)))
        room.alpha_composite(face, (middle - face.width // 2, height + 30 - face.height))
        pen.rectangle((middle - 29, height - 30, middle + 29, height + 30), outline="#c98343")
    # tall lamps on the floor
    for middle in (60, 1040):
        pen.rectangle((middle - 1, 210, middle + 1, FLOOR + 8), fill="#33272a")
        pen.ellipse((middle - 14, FLOOR + 5, middle + 14, FLOOR + 12), fill="#33272a")
        pen.polygon([(middle - 16, 172), (middle + 16, 172), (middle + 27, 212), (middle - 27, 212)], fill="#f0d9a0", outline="#8a5a24")
    return room


def draw_parcel():
    parcel = Image.new("RGBA", (44, 32))
    pen = ImageDraw.Draw(parcel)
    pen.rectangle((0, 4, 43, 31), fill="#c08a50", outline="#4d2f16")
    pen.rectangle((1, 5, 42, 10), fill="#d9a868")
    pen.rectangle((19, 4, 24, 31), fill="#e9d3a4")
    pen.rectangle((27, 15, 39, 25), fill="#fbf6e6", outline="#8a6a40")
    for start, end in (((31, 17), (31, 22)), ((31, 22), (35, 22))):
        pen.line((*start, *end), fill="#33272a", width=2)
    pen.ellipse((5, 14, 14, 23), outline="#b5482f")
    return parcel


if __name__ == "__main__":
    (ART / "street").mkdir(exist_ok=True)
    draw_street().save(ART / "street/street.png")
    draw_street_things().save(ART / "street/things.png")
    draw_living_room().save(ART / "street/living-room.png")
    draw_bus().save(ART / "street/bus.png")
    draw_parcel().save(ART / "street/parcel.png")
    draw_people()
    draw_other_dog()
    print("Street written to", ART / "street")
