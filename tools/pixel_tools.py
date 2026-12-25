"""Turns photo cutouts into clean pixel art with a small fixed palette."""
import colorsys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

CUTOUTS = Path(__file__).resolve().parent / "cutouts"


def rgb(hex_colour):
    return tuple(int(hex_colour[start:start + 2], 16) for start in (1, 3, 5))


def load_cutout(name, flip=False, trim=0):
    """Open a cutout; trim removes that many pixels of background halo."""
    image = Image.open(CUTOUTS / f"{name}.png").convert("RGBA")
    if trim:
        image.putalpha(image.getchannel("A").filter(ImageFilter.MinFilter(trim * 2 + 1)))
    return image.transpose(Image.FLIP_LEFT_RIGHT) if flip else image


def recolour(image, ramp, gamma=1.0, darkest=2, brightest=98, accents=(), even_light=0.0):
    """Map brightness onto a coat palette.

    Accents are (box, hue range, boost) areas that keep their own colour.
    even_light removes large shadows and backlight, from 0 (keep) to 1 (flat).
    """
    pixels = np.asarray(image, float) / 255
    colours, alpha = pixels[..., :3], pixels[..., 3]
    brightness = colours @ [0.3, 0.59, 0.11]
    if even_light:
        solid = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))
        glow = Image.fromarray((brightness * alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))
        surroundings = np.asarray(glow, float) / np.maximum(np.asarray(solid, float), 1)
        brightness = brightness / np.maximum(surroundings, 0.04) ** even_light
    low, high = np.percentile(brightness[alpha > 0.8], (darkest, brightest))
    level = ((brightness - low) / (high - low)).clip(0, 1) ** gamma * (len(ramp) - 1)
    palette = np.array([rgb(colour) for colour in ramp], float) / 255
    result = np.stack([np.interp(level, range(len(ramp)), palette[:, channel]) for channel in range(3)], -1)
    for (left, top, right, bottom), (hue_from, hue_to), boost in accents:
        area = colours[top:bottom, left:right]
        hue_saturation = np.array([colorsys.rgb_to_hsv(*pixel) for pixel in area.reshape(-1, 3)]).reshape(area.shape)
        hue = (hue_saturation[..., 0] * 360 + 180) % 360 - 180
        keep = (hue >= hue_from) & (hue <= hue_to) & (hue_saturation[..., 1] > 0.33) & (hue_saturation[..., 2] > 0.3)
        result[top:bottom, left:right][keep] = (area[keep] * boost).clip(0, 1)
    return Image.fromarray((np.dstack([result, alpha]) * 255).astype(np.uint8), "RGBA")


def cut_part(image, polygon, feather=0):
    """Copy one body part out of the picture, optionally with a soft edge."""
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    if feather:
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
    part = image.copy()
    alpha = np.asarray(image.getchannel("A"), float) * np.asarray(mask, float) / 255
    part.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    return part


def add_tufts(image, tips, base_y, colours, half_width):
    """Draw loose hairs on top of the head, where the cutout is too smooth."""
    pen = ImageDraw.Draw(image)
    for index, (x, y) in enumerate(tips):
        pen.polygon([(x - half_width, base_y), (x, y), (x + half_width, base_y)],
                    fill=(*rgb(colours[index % len(colours)]), 255))
    return image


def shade(image, polygon, amount, feather=8):
    """Darken one area, for example ears or a dark muzzle."""
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    strength = np.asarray(mask.filter(ImageFilter.GaussianBlur(feather)), float)[..., None] / 255
    pixels = np.asarray(image, float).copy()
    pixels[..., :3] *= 1 - strength * (1 - amount)
    return Image.fromarray(pixels.astype(np.uint8), "RGBA")


def box_average(values, reach):
    """Average of the square around every pixel."""
    total = np.pad(values, reach + 1, mode="constant").cumsum(0).cumsum(1)
    size = 2 * reach + 1
    return (total[size:, size:] - total[:-size, size:] - total[size:, :-size] + total[:-size, :-size])[:-1, :-1] / size ** 2


def fill_behind(image, polygon, inset=9, top=0):
    """Remove a moving part and fill the hole with the fur around it.

    The filled area is slightly smaller than the part, so it never shows beside it.
    Everything above top is left empty, so a tilting head leaves nothing behind.
    """
    hole = Image.new("L", image.size)
    ImageDraw.Draw(hole).polygon(polygon, fill=255)
    hole = np.asarray(hole) > 0
    pixels = np.asarray(image, float).copy()
    alpha = image.getchannel("A")
    known = (pixels[..., 3] > 200) & ~hole
    filled, done = pixels[..., :3].copy(), known.copy()
    for reach in (6, 14, 30, 70, 160):
        weight = box_average(known.astype(float), reach)
        spread = np.dstack([box_average(pixels[..., channel] * known, reach) for channel in range(3)])
        new = ~done & (weight > 0.02)
        filled[new] = (spread / np.maximum(weight, 1e-6)[..., None])[new]
        done |= new
    pixels[hole, :3] = filled[hole]
    smaller = np.asarray(alpha.filter(ImageFilter.MinFilter(inset * 2 + 1)))
    pixels[..., 3] = np.where(hole, np.where(done, smaller, 0), pixels[..., 3])
    pixels[:top, :, 3][hole[:top]] = 0
    return Image.fromarray(pixels.clip(0, 255).astype(np.uint8), "RGBA")


def darken(image, amount):
    pixels = np.asarray(image, float).copy()
    pixels[..., :3] *= amount
    return Image.fromarray(pixels.astype(np.uint8), "RGBA")


def place(canvas, part, pivot, target, angle=0, scale=1.0):
    """Paste a part so its pivot lands on the target, turned and scaled around that point."""
    radians = np.radians(angle)
    cosine, sine = np.cos(radians) / scale, np.sin(radians) / scale
    matrix = (cosine, sine, pivot[0] - cosine * target[0] - sine * target[1],
              -sine, cosine, pivot[1] + sine * target[0] - cosine * target[1])
    canvas.alpha_composite(part.transform(canvas.size, Image.AFFINE, matrix, Image.BICUBIC))


def sample(image, source_x, source_y):
    """Pick smooth colours from any points of a picture; outside is transparent."""
    pixels = np.asarray(image, float)
    pixels = np.pad(np.dstack([pixels[..., :3] * pixels[..., 3:] / 255, pixels[..., 3]]), ((1, 2), (1, 2), (0, 0)))
    source_x = (source_x + 1).clip(0, image.width + 1)
    source_y = (source_y + 1).clip(0, image.height + 1)
    column, row = source_x.astype(int), source_y.astype(int)
    mix_x, mix_y = (source_x - column)[..., None], (source_y - row)[..., None]
    result = ((pixels[row, column] * (1 - mix_x) + pixels[row, column + 1] * mix_x) * (1 - mix_y)
              + (pixels[row + 1, column] * (1 - mix_x) + pixels[row + 1, column + 1] * mix_x) * mix_y)
    result[..., :3] = result[..., :3] / np.maximum(result[..., 3:], 1) * 255
    return Image.fromarray(result.clip(0, 255).astype(np.uint8), "RGBA")


def bend_neck(image, neck, chin, angle, drop):
    """Turn and lower everything above the chin; the neck stretches softly and the body stays exactly as it is."""
    across, down = np.meshgrid(np.arange(image.width, dtype=float), np.arange(neck[1], dtype=float))
    progress = ((neck[1] - down) / (neck[1] - chin)).clip(0, 1)
    progress = progress ** 2 * (3 - 2 * progress)
    turn, across, down = np.radians(angle) * progress, across - neck[0], down - neck[1] - drop * progress
    top = sample(image, across * np.cos(turn) + down * np.sin(turn) + neck[0],
                 down * np.cos(turn) - across * np.sin(turn) + neck[1])
    result = image.copy()
    result.paste(top, (0, 0))
    return result


def place_bent(canvas, part, pivot, target, angle, bend, reach):
    """Paste a part that is turned by angle at the pivot and by angle + bend from reach onwards.

    The turn grows smoothly in between, so fur stretches instead of breaking at the joint.
    """
    left, top, right, bottom = part.getbbox()
    radius = int(max(np.hypot(x - pivot[0], y - pivot[1]) for x in (left, right) for y in (top, bottom))) + 2
    start = np.maximum(np.round(target).astype(int) - radius, 0)
    end = np.minimum(np.round(target).astype(int) + radius, canvas.size)
    across, down = np.meshgrid(np.arange(start[0], end[0]) - target[0], np.arange(start[1], end[1]) - target[1])
    progress = (np.hypot(across, down) / reach).clip(0, 1)
    turn = np.radians(angle + bend * progress ** 2 * (3 - 2 * progress))
    source_x = across * np.cos(turn) + down * np.sin(turn) + pivot[0]
    source_y = down * np.cos(turn) - across * np.sin(turn) + pivot[1]
    result = sample(part, source_x, source_y)
    canvas.alpha_composite(result, tuple(int(edge) for edge in start))


def pixelate(image, size, palette, outline, sharpness=130):
    """Shrink to real pixels, snap to the palette, clean up stray dots and add an outline."""
    pixels = np.asarray(image, float) / 255
    alpha = pixels[..., 3:]
    layers = np.dstack([pixels[..., :3] * alpha, alpha])
    small = np.dstack([np.asarray(Image.fromarray(layers[..., channel].astype(np.float32)).resize(size, Image.BOX))
                       for channel in range(4)])
    solid = close_tiny_gaps(small[..., 3] > 0.5)
    colours = (small[..., :3] / np.maximum(small[..., 3:], 0.01)).clip(0, 1)
    colours[small[..., 3] < 0.05] = np.array(rgb(palette[len(palette) // 2])) / 255
    sharp = Image.fromarray((colours * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2, sharpness, 0))
    choices = np.array([rgb(colour) for colour in palette], float)
    # weights follow how strongly the eye reacts to each channel
    distance = (((np.asarray(sharp, float)[:, :, None] - choices) ** 2) * [0.3, 0.59, 0.25]).sum(-1)
    distance += accent_penalty(np.asarray(sharp, float), choices)
    index = distance.argmin(-1)
    index = remove_stray_dots(index, solid)
    result = np.dstack([choices[index], np.where(solid, 255, 0)]).astype(np.uint8)
    padded = np.pad(solid, 1)
    touching = padded[2:, 1:-1] | padded[:-2, 1:-1] | padded[1:-1, 2:] | padded[1:-1, :-2]
    result[touching & ~solid] = (*rgb(outline), 255)
    return Image.fromarray(result, "RGBA")


def close_tiny_gaps(solid, largest=14):
    """Fill pinholes between the legs, which would flicker as black specks."""
    areas = Image.fromarray(np.pad(np.where(solid, 255, 0), 1).astype(np.uint8)).copy()
    ImageDraw.floodfill(areas, (0, 0), 128)
    for row, column in np.argwhere(np.asarray(areas) == 0):
        if areas.getpixel((int(column), int(row))) == 0:
            before = np.array(areas) == 0
            ImageDraw.floodfill(areas, (int(column), int(row)), 128)
            gap = before & (np.array(areas) != 0)
            if gap.sum() <= largest:
                solid = solid | gap[1:-1, 1:-1]
    return solid


def accent_penalty(colours, choices):
    """Keep vivid palette colours (tongue, bow tie, tag) away from plain fur."""
    def vividness(values):
        return values.max(-1) - values.min(-1)

    def hue(values):
        red, green, blue = values[..., 0], values[..., 1], values[..., 2]
        return np.degrees(np.arctan2(np.sqrt(3) * (green - blue), 2 * red - green - blue))

    gap = np.abs((hue(colours)[..., None] - hue(choices) + 180) % 360 - 180)
    is_accent = (vividness(choices) > 85) & ((hue(choices) < 18) | (hue(choices) > 90))
    return np.where(is_accent & ((gap > 28) | (vividness(colours)[..., None] < 55)), 1e6, 0)


def remove_stray_dots(index, solid):
    """A pixel unlike all four neighbours takes the colour of the closest one in the palette."""
    values = np.pad(np.where(solid, index, -1000), 1, constant_values=-1000)
    around = np.stack([values[2:, 1:-1], values[:-2, 1:-1], values[1:-1, 2:], values[1:-1, :-2]])
    distance = np.abs(around - index)
    closest = np.take_along_axis(around, distance.argmin(0)[None], 0)[0]
    stray = solid & (distance.min(0) > 0) & (closest >= 0)
    return np.where(stray, closest, index)


def stamp(image, x, y, rows, key):
    """Draw a few exact pixels, for eyes and lettering; spaces are left untouched."""
    for row_index, row in enumerate(rows):
        for column_index, symbol in enumerate(row):
            position = (round(x) + column_index, round(y) + row_index)
            if symbol != " " and 0 <= position[0] < image.width and 0 <= position[1] < image.height:
                image.putpixel(position, (*rgb(key[symbol]), 255))
