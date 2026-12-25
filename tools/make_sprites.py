"""Run this to rebuild every PNG and GIF in the sprites folder."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from dogs import CAST, WALK_STEPS, draw_portrait

OUTPUT = Path(__file__).resolve().parent.parent / "sprites"
PREVIEW_BACKGROUND = "#7fb0a4"
PREVIEW_ZOOM = 4
SHADOW_COLOUR, SHADOW_ROOM = (30, 8, 10), 6


def enlarged(image, zoom):
    return image.resize((image.width * zoom, image.height * zoom), Image.NEAREST)


def save_animation(frames, milliseconds, path):
    pictures = []
    for frame in frames:
        backdrop = Image.new("RGBA", frame.size, PREVIEW_BACKGROUND)
        backdrop.alpha_composite(frame)
        pictures.append(enlarged(backdrop, PREVIEW_ZOOM).convert("RGB"))
    pictures[0].save(path, save_all=True, append_images=pictures[1:], duration=milliseconds, loop=0)


def add_moving_floor(frames, step):
    """Tiles that pass by at walking speed, so the paws can be seen gripping the floor."""
    tile, pictures = step * len(frames), []
    for index, frame in enumerate(frames):
        picture = Image.new("RGBA", (frame.width, frame.height + 8), PREVIEW_BACKGROUND)
        floor = frame.getbbox()[3] - 6 if index == 0 else floor
        pen = ImageDraw.Draw(picture)
        pen.rectangle((0, floor, picture.width, picture.height), fill="#a8402f")
        for left in range(-index * step, picture.width, tile):
            pen.line((left, floor, left, picture.height), fill="#7f2c22")
        picture.alpha_composite(frame)
        pictures.append(picture)
    return pictures


def make_shadows(frames, contact=9):
    """What each frame leaves on the floor: a soft patch under the body, darkest right below paws and rump.
    contact: how close to the floor something has to be to count as touching it."""
    shapes = [np.asarray(frame)[..., 3] > 0 for frame in frames]
    height, width = shapes[0].shape
    # the lowest row of the dog in every column
    lowest = [np.where(shape.any(0), height - 1 - shape[::-1].argmax(0), -99) for shape in shapes]
    floor = max(int(rows.max()) for rows in lowest) + 1
    columns = np.where(np.any([rows > floor - 16 for rows in lowest], axis=0))[0]
    middle, reach = (columns[0] + columns[-1]) / 2, (columns[-1] - columns[0]) / 2 + 3
    down, across = np.mgrid[0:height + SHADOW_ROOM, 0:width]
    patch = np.abs((across - middle) / reach) ** 2.6 + np.abs((down - floor + 3) / 5.5) ** 2.6 < 1
    strip = Image.new("RGBA", (width * len(frames), height + SHADOW_ROOM))
    for index, rows in enumerate(lowest):
        touching = (rows > floor - contact) & (down > rows - 2) & (down <= np.maximum(rows + 1, floor))
        strength = np.where(touching, 165, np.where(patch, 95, 0)).astype(np.uint8)
        picture = np.dstack([np.full_like(strength, value) for value in SHADOW_COLOUR] + [strength])
        strip.paste(Image.fromarray(picture, "RGBA"), (index * width, 0))
    return strip


def build_dog(name, member):
    folder = OUTPUT / name
    (folder / "shadows").mkdir(parents=True, exist_ok=True)
    rows = []
    for animation, (draw, poses, milliseconds) in member["animations"].items():
        frames = [draw(name, each_pose) for each_pose in poses]
        strip = Image.new("RGBA", (frames[0].width * len(frames), frames[0].height))
        for index, frame in enumerate(frames):
            strip.paste(frame, (index * frame.width, 0))
        strip.save(folder / f"{animation}.png")
        # a sniffing nose is close to the floor but does not touch it
        make_shadows(frames, contact=7 if animation == "sniff" else 9).save(folder / "shadows" / f"{animation}.png")
        save_animation(frames, milliseconds, folder / f"{animation}.gif")
        if animation == "walk":
            save_animation(add_moving_floor(frames, WALK_STEPS[name]), milliseconds, folder / "walk-on-floor.gif")
        rows.append((animation, strip))
    portraits = []
    for expression, settings in member["portraits"].items():
        portrait = draw_portrait(name, **settings)
        portrait.save(folder / f"{expression}.png")
        portraits.append(portrait)
    return rows, portraits


def build_overview(name, rows, portraits):
    font = ImageFont.load_default(28)
    zoom = PREVIEW_ZOOM
    width = 64 * 6 + 40 + max(strip.width for _, strip in rows) * zoom + 60
    height = max(600 + (len(portraits) - 1) * 380 + 60, sum(strip.height * zoom + 44 for _, strip in rows) + 40)
    sheet = Image.new("RGBA", (width, height), PREVIEW_BACKGROUND)
    pen = ImageDraw.Draw(sheet)
    pen.text((30, 24), name.upper(), font=ImageFont.load_default(56), fill="#1d2b2a")
    sheet.alpha_composite(enlarged(portraits[0], 6), (20, 90))
    for index, portrait in enumerate(portraits[1:]):
        sheet.alpha_composite(enlarged(portrait, 4), (76, 660 + index * 380))
    top = 20
    for animation, strip in rows:
        pen.text((450, top), animation, font=font, fill="#1d2b2a")
        sheet.alpha_composite(enlarged(strip, zoom), (450, top + 34))
        top += strip.height * zoom + 44
    sheet.convert("RGB").save(OUTPUT / f"{name}-overview.png")


def build_everything(name):
    build_overview(name, *build_dog(name, CAST[name]))


if __name__ == "__main__":
    with ProcessPoolExecutor() as workers:
        list(workers.map(build_everything, CAST))
    print("Sprites written to", OUTPUT)
