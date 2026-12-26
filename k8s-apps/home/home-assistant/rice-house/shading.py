"""Bake floor-level contact shadows from the unchanged Rice House triangles."""
import math
import random
import struct

WIDTH, HEIGHT = 256, 512  # one texel per model inch


def footprint(mask, triangle):
    # Scan-convert projected triangles, ignoring rugs and overhead geometry.
    if max(v[1] for v in triangle) < 2 or min(v[1] for v in triangle) > 48:
        return
    points = [(x + 5, -z + 16) for x, _, z in triangle]
    edges = list(zip(points, points[1:] + points[:1]))
    ys = [y for _, y in points]
    for row in range(max(0, int(min(ys))), min(HEIGHT, math.ceil(max(ys)))):
        y = row + 0.5
        xs = [a + (y - b) * (c - a) / (d - b)
              for (a, b), (c, d) in edges if (b <= y < d or d <= y < b)]
        if len(xs) == 2:
            left = max(0, round(min(xs)))
            right = min(WIDTH, round(max(xs)))
            if right > left:
                i = row * WIDTH + left
                mask[i:i + right - left] = bytes([1]) * (right - left)


def occlusion(mask):
    # Integral image for constant-time samples at three penumbra widths.
    stride = WIDTH + 1
    sums = [0] * (stride * (HEIGHT + 1))
    for y in range(HEIGHT):
        total = 0
        for x in range(WIDTH):
            total += mask[y * WIDTH + x]
            i = y * stride + x + 1
            sums[i + stride] = sums[i] + total

    result = bytearray()
    for y in range(HEIGHT):
        for x in range(WIDTH):
            shadow = 0
            for r, weight in ((2, 90), (6, 74), (16, 66)):
                a, b = max(0, x - r), min(WIDTH, x + r + 1)
                top = max(0, y - r) * stride
                bottom = min(HEIGHT, y + r + 1) * stride
                area = sums[bottom+b] - sums[bottom+a] - sums[top+b] + sums[top+a]
                shadow += weight * area / (2*r + 1)**2
            result.append(round(shadow))
    return result


def bake(mesh, parts):
    vertices = [tuple(v / .0254 for v in xyz)
                for xyz in struct.iter_unpack('<3f24x', mesh)]
    masks = [bytearray(WIDTH * HEIGHT) for _ in range(2)]
    for floor, name, start, count in parts:
        if name.startswith('Section ') or name in {
            'Front leaf', 'Front deadbolt', 'Glazing', 'Curtains', 'Ceiling fan',
            'Return stairs', 'Stair sconce', 'Arc 1', 'Arc 2', 'Arc 3',
        }:
            continue
        for i in range(start, start + count, 3):
            footprint(masks[floor], vertices[i:i+3])
    # RG hold floor shadows, B supplies repeatable, mipmapped material grain.
    atlas = bytearray(WIDTH * HEIGHT * 3)
    atlas[0::3], atlas[1::3] = map(occlusion, masks)
    atlas[2::3] = random.Random(707).randbytes(WIDTH * HEIGHT)
    return atlas
