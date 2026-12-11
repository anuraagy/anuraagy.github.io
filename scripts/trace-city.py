"""Convert the supplied panel's grayscale linework to Canvas path data.

Run with uv run --with opencv-python-headless python scripts/trace-city.py PANEL.png.
The source panel stays outside the repository. The browser only receives vector paths.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np


# Mask the original figure only. The surrounding city, cliff and smoke stay in the trace.
FIGURE = [
    (489, 321), (500, 323), (515, 339), (533, 343), (552, 350),
    (546, 338), (558, 324), (574, 321), (581, 330), (586, 317),
    (585, 300), (588, 284), (596, 285), (601, 299), (601, 315),
    (608, 315), (609, 337), (600, 361), (591, 386), (603, 395),
    (624, 412), (641, 415), (665, 435), (668, 444), (654, 444),
    (645, 456), (608, 470), (591, 484), (578, 499), (569, 496),
    (549, 466), (546, 481), (547, 495), (525, 503), (524, 495),
    (536, 478), (535, 468), (529, 462), (531, 433), (536, 414),
    (537, 393), (519, 385), (503, 373), (500, 365), (505, 348),
    (490, 336),
]


def remove_figure(source):
    mask = np.zeros(source.shape, dtype=np.uint8)
    cv2.fillPoly(mask, [np.array(FIGURE, dtype=np.int32)], 255)
    mask = cv2.dilate(mask, np.ones((5, 5), dtype=np.uint8))
    softened = cv2.medianBlur(source, 5)
    repair = cv2.inpaint(softened, mask, 8, cv2.INPAINT_TELEA)
    repair = cv2.GaussianBlur(repair, (0, 0), 6)
    repair = np.maximum(repair, 234)
    rng = np.random.default_rng(19)
    repair = np.clip(repair.astype(float) + rng.normal(0, 2, repair.shape), 0, 255)
    alpha = cv2.GaussianBlur(mask, (0, 0), 1.05) / 255.0
    return np.round(source * (1 - alpha) + repair * alpha).astype(np.uint8)


def path_data(contours):
    paths = []
    for contour in contours:
        if cv2.contourArea(contour) < 1.1:
            continue
        points = cv2.approxPolyDP(contour, .48, True).reshape(-1, 2)
        if len(points) < 3:
            continue
        first, *rest = points
        paths.append(f"M{first[0]} {first[1]}l")
        previous = first
        for point in rest:
            x, y = point - previous
            paths.append(f"{x} {y} ")
            previous = point
        paths.append("z")
    return "".join(paths)


def main():
    source = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
    if source is None or source.shape != (619, 825):
        raise SystemExit("Pass the original 825 × 619 panel.")
    ink = remove_figure(source)
    # Strengthen scan edges before tracing to keep the facades clean at full screen.
    soft = cv2.GaussianBlur(ink, (0, 0), .77)
    ink = cv2.addWeighted(ink, 2.25, soft, -1.25, 0)
    ink = cv2.resize(ink, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    layers = []
    for threshold, tone in [(227, 230), (201, 188), (174, 140), (146, 92), (116, 57), (87, 30)]:
        mask = cv2.threshold(ink, threshold, 255, cv2.THRESH_BINARY_INV)[1]
        contours, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        layers.append([tone, path_data(contours)])
    target = Path(__file__).resolve().parents[1] / "city-linework.js"
    contents = [
        "// Vector paths traced from the supplied panel by scripts/trace-city.py.",
        "export const traceSize = [1650, 1238];",
        "export const inkLayers = [",
        *(f"  {json.dumps(layer, ensure_ascii=True, separators=(',', ':'))}," for layer in layers),
        "];",
    ]
    target.write_text("\n".join(contents) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
