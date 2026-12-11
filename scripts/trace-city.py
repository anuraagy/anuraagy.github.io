"""Convert the supplied panel's grayscale linework to Canvas path data.

Run with uv run --with opencv-python-headless python scripts/trace-city.py PANEL.png.
The source panel stays outside the repository. The browser only receives vector paths.
"""

import json
import sys
from pathlib import Path

import cv2


def path_data(contours):
    paths = []
    for contour in contours:
        if cv2.contourArea(contour) < .85:
            continue
        points = cv2.approxPolyDP(contour, .32, True).reshape(-1, 2)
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
    if len(sys.argv) != 2:
        raise SystemExit("Usage: trace-city.py PANEL.png")
    source = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
    if source is None:
        raise SystemExit("Pass a readable reference panel.")

    # Trace the whole panel, including the figure and cloak marks.
    soft = cv2.GaussianBlur(source, (0, 0), .56)
    sharpened = cv2.addWeighted(source, 1.9, soft, -.9, 0)
    # Locate contours between source pixels for smoother fine lines at larger scales.
    ink = cv2.resize(sharpened, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC)
    height, width = ink.shape
    layers = []
    for threshold, tone in [(237, 233), (214, 206), (187, 170), (156, 132), (126, 90), (94, 47), (58, 8)]:
        mask = cv2.threshold(ink, threshold, 255, cv2.THRESH_BINARY_INV)[1]
        contours, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        layers.append([tone, path_data(contours)])
    target = Path(__file__).resolve().parents[1] / "city-linework.js"
    contents = [
        "// Vector paths traced from the supplied panel by scripts/trace-city.py.",
        f"export const traceSize = [{width}, {height}];",
        "export const inkLayers = [",
        *(f"  {json.dumps(layer, ensure_ascii=True, separators=(',', ':'))}," for layer in layers),
        "];",
    ]
    target.write_text("\n".join(contents) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
