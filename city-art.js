import { inkLayers, traceSize } from "./city-linework.js";

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 960;

export const landmarks = [
  { id: "miter", name: "Miter", x: 978, y: 444, marker: [971, 310], clearance: [87, 46] },
  { id: "purdue", name: "Purdue", x: 470, y: 491, marker: [464, 339], clearance: [70, 52] },
  { id: "ladder", name: "Ladder", x: 335, y: 674, marker: [333, 606], clearance: [89, 46] },
  { id: "yc", name: "Y Combinator", x: 1285, y: 686, marker: [1275, 610], clearance: [91, 52] },
  { id: "microsoft", name: "Microsoft", x: 1255, y: 290, marker: [1256, 223], clearance: [94, 45] },
  { id: "anime", name: "Anime theater", x: 606, y: 821, marker: [605, 751], clearance: [84, 53] },
];

const ink = "#242424";
const paper = "#f9f9f9";
const tracedPaths = inkLayers.map(([tone, path]) => [tone, new Path2D(path)]);

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function pointBetween(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function polygon(points, close = true) {
  const path = new Path2D();
  points.forEach(([x, y], index) => index ? path.lineTo(x, y) : path.moveTo(x, y));
  if (close) path.closePath();
  return path;
}

export function drawCity(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / WORLD_WIDTH, 0, 0, canvas.height / WORLD_HEIGHT, 0, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  function paint(path, fill, stroke = ink, weight = .7) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
  }

  function line(points, color = ink, weight = .7) {
    paint(polygon(points, false), null, color, weight);
  }

  function oval(x, y, rx, ry, fill, stroke = ink, weight = .7) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    paint(path, fill, stroke, weight);
  }

  function hatch(path, [x, y, w, h], random, shade, count, length = 8, slope = -1.35) {
    ctx.save();
    ctx.clip(path);
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const px = x + random() * w;
      const py = y + random() * h;
      const size = random() * length + 1;
      ctx.moveTo(px, py);
      ctx.lineTo(px + size, py + size * slope);
    }
    ctx.strokeStyle = shade;
    ctx.lineWidth = .58;
    ctx.stroke();
    ctx.restore();
  }

  function sign(text, x, y, fontSize, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.font = `900 ${fontSize}px "Space Grotesk", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = ctx.measureText(text).width + fontSize * .85;
    paint(polygon([[-width / 2, -fontSize * .65], [width / 2, -fontSize * .65], [width / 2, fontSize * .65], [-width / 2, fontSize * .65]]), paper);
    ctx.fillStyle = ink;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function footprint(x, y, width, depth, direction = 1) {
    return [[x - width / 2, y - depth * .14 * direction], [x - width * .09, y - depth / 2 * direction],
      [x + width / 2, y + depth * .04 * direction], [x + width * .11, y + depth / 2 * direction]];
  }

  function block(x, y, width, depth, height, random, options = {}) {
    const { roof = "flat", shade = "#dedede", detailed = false, tower = false } = options;
    const ground = footprint(x, y, width, depth);
    const top = ground.map(([px, py]) => [px, py - height]);
    const faces = [[0, 3], [3, 2]];
    paint(polygon(ground.map(([px, py]) => [px + 4, py + 4])), "#5555", null);
    for (const [index, [a, b]] of faces.entries()) {
      const face = polygon([top[a], top[b], ground[b], ground[a]]);
      paint(face, index === 0 ? shade : "#aaa", "#2e2e2e", detailed ? 1.2 : .62);
      hatch(face, [x - width / 2, y - height - depth / 2, width, height + depth],
        random, index === 0 ? "#3335" : "#3337", Math.ceil(width * height / 19), 3.1, -1.9);
      const floors = Math.max(1, Math.floor(height / (detailed ? 11 : 7)));
      const panes = Math.max(1, Math.round(Math.abs(top[b][0] - top[a][0]) / (detailed ? 12 : 6)));
      if (tower) {
        for (let row = 0; row < height; row += 3.3) {
          const left = [top[a][0], top[a][1] + row];
          const right = [top[b][0], top[b][1] + row];
          line([left, right], "#4448", row % 4 < 1 ? .58 : .36);
          for (let column = 0; column < panes * 2; column++) {
            const p = pointBetween(left, right, (column + (row % 2 < 1 ? .25 : .64)) / (panes * 2));
            line([p, [p[0], p[1] + 3]], "#6669", .48);
          }
        }
      }
      for (let row = 1; row <= floors; row++) {
        const level = row * height / (floors + 1);
        const aLow = [top[a][0], top[a][1] + level];
        const bLow = [top[b][0], top[b][1] + level];
        line([aLow, bLow], "#3339", detailed ? .75 : .45);
        for (let col = 0; col < panes; col++) {
          if (random() < .1 || (tower && (row % 3 !== 0 || col !== Math.floor(panes / 2)))) continue;
          const one = pointBetween(aLow, bLow, (col + .24) / panes);
          const two = pointBetween(aLow, bLow, (col + .79) / panes);
          const windowHeight = Math.min(height / (floors + 1) * .61, 8);
          paint(polygon([one, two, [two[0], two[1] - windowHeight], [one[0], one[1] - windowHeight]]),
            random() > .64 ? "#eee" : index ? "#555" : "#777", "#363636", .43);
          if (detailed) {
            const center = pointBetween(one, two, .52);
            line([center, [center[0], center[1] - windowHeight]], "#333", .55);
          }
        }
      }
    }

    if (roof === "ridge") {
      const peak = pointBetween(top[0], top[1], .52);
      const far = pointBetween(top[3], top[2], .52);
      peak[1] -= depth * .3;
      far[1] -= depth * .3;
      const farRoof = polygon([top[1], top[2], far, peak]);
      const nearRoof = polygon([top[0], peak, far, top[3]]);
      const roofBounds = [x - width / 2, y - height - depth, width, depth * 1.7];
      paint(farRoof, "#d0d0d0");
      paint(nearRoof, "#bcbcbc");
      hatch(farRoof, roofBounds, random, "#40404060", Math.ceil(width * depth / 11), 4.2, .6);
      hatch(nearRoof, roofBounds, random, "#34343479", Math.ceil(width * depth / 10), 4.2, .43);
      paint(polygon([top[3], far, top[2]]), "#ddd");
      for (let t = .1; t < 1; t += .115) {
        const p = pointBetween(peak, far, t);
        line([pointBetween(top[0], top[3], t), p, pointBetween(top[1], top[2], t)], "#555", .45);
      }
      return;
    }

    paint(polygon(top), "#e9e9e9");
    const center = [x, y - height];
    const edge = top.map((corner) => pointBetween(center, corner, .85));
    const roofDeck = polygon(edge);
    paint(roofDeck, "#dadada", "#666", .48);
    hatch(roofDeck, [x - width / 2, y - height - depth / 2, width, depth],
      random, "#4d4d4d63", Math.ceil(width * depth / 12), 2.3, -.45);
    for (let t = .13; t < .93; t += .14) {
      line([pointBetween(edge[0], edge[1], t), pointBetween(edge[3], edge[2], 1 - t)], "#7575759c", .46);
    }
    if (random() > .35 && width > 10) {
      const size = width * (.1 + random() * .13);
      const vent = footprint(center[0] + (random() - .6) * width * .4, center[1], size * 2, size);
      paint(polygon(vent.map(([px, py]) => [px + 1.1, py + 1.9])), "#808080", null);
      paint(polygon(vent), paper, "#555", .5);
    }
  }

  function crane(x, y, width, height, direction = 1) {
    const top = y - height;
    const end = x + width * direction;
    const edge = x - 7;
    line([[edge, y], [edge, top + 8], [x + 1, top], [x + 1, y]], "#282828", 1.4);
    line([[x - width * .19 * direction, top + 5], [end, top - 15], [end, top - 11], [x - width * .2 * direction, top + 11]], "#222", 1.65);
    for (let row = top + 12; row < y - 5; row += 8) {
      line([[edge, row], [x, row + 7], [edge, row + 7]], "#373737", .85);
    }
    for (let col = 8; col < width; col += 9) {
      const start = x + col * direction;
      const high = top + 2 - col * 17 / width;
      line([[start, high], [start + 4 * direction, high + 4]], "#333", .8);
    }
    line([[end - width * .19 * direction, top - 10], [end - width * .19 * direction, top + 31]], "#181818", 1);
    line([[end - width * .19 * direction, top + 31], [end - width * .19 * direction + 4, top + 33]], "#222", 1.5);
  }

  function bellTower(x, y, random) {
    block(x, y, 106, 65, 13, random, { detailed: true });
    block(x, y - 14, 57, 43, 15, random, { detailed: true });
    block(x, y - 24, 43, 31, 102, random, { detailed: true, shade: "#b9b9b9", tower: true });
    block(x, y - 122, 56, 39, 9, random, { detailed: true });
    block(x, y - 132, 44, 31, 27, random, { detailed: true, shade: "#eee" });
    block(x, y - 159, 42, 30, 16, random, { shade: "#575757" });
    const chamber = footprint(x, y - 174, 44, 32);
    for (let i = 0; i < chamber.length; i++) {
      const [columnX, columnY] = chamber[i];
      line([[columnX, columnY], [columnX, columnY + 13]], "#f3f3f3", 2.5);
      line([[columnX + 1.6, columnY], [columnX + 1.6, columnY + 13]], "#414141", .68);
    }
    const peak = [x - 1, y - 203];
    const base = footprint(x, y - 174, 45, 32);
    paint(polygon([base[0], peak, base[3]]), "#b5b5b5", ink, 1.25);
    paint(polygon([base[3], peak, base[2]]), "#787878", ink, 1.25);
    line([[x - 1, y - 207], peak], ink, 1.3);
    oval(x + 11, y - 147, 5.3, 6.6, "#e7e7e7", ink, 1);
    line([[x + 11, y - 150], [x + 11, y - 147], [x + 13, y - 146]]);
    oval(x - 11, y - 145, 5.7, 6.9, "#f5f5f5", ink, 1.15);
    line([[x - 11, y - 149], [x - 11, y - 145], [x - 8, y - 143]]);
    sign("PURDUE", x + 38, y - 25, 10, -.27);
  }

  function miterSite(x, y, random) {
    block(x, y + 7, 137, 70, 11, random, { detailed: true, shade: "#c2c2c2" });
    for (let level = 0; level < 7; level++) {
      const py = y - level * 15;
      const floor = footprint(x, py, 121, 66);
      const slab = polygon(floor);
      paint(slab, level === 6 ? "#e2e2e2" : "#a0a0a0", ink, 1.1);
      hatch(slab, [x - 63, py - 34, 126, 68], random, "#5558", 570, 4, -.65);
      line([floor[0], floor[3], floor[2]], ink, 2.2);
      line([[floor[0][0], floor[0][1] + 2.9], [floor[3][0], floor[3][1] + 2.9],
        [floor[2][0], floor[2][1] + 2.9]], "#888", .8);
      for (const [a, b] of [[0, 3], [3, 2]]) {
        for (let part = 0; part <= 4; part++) {
          const [px, yy] = pointBetween(floor[a], floor[b], part / 4);
          line([[px, yy], [px, yy + (level ? 14 : 9)]], "#303030", 2.1);
          if (part < 4 && level > 0) {
            const [nx, ny] = pointBetween(floor[a], floor[b], (part + 1) / 4);
            line([[px, yy + 13], [nx, ny]], "#777", .68);
          }
        }
      }
    }
    for (let column = 0; column < 17; column++) {
      const [px, py] = pointBetween([x - 34, y - 81], [x + 32, y - 101], column / 17);
      line([[px, py + 2], [px, py - 4 - random() * 6]], "#4e4e4e", .65);
    }
    crane(x + 38, y - 17, 106, 137, -1);
    crane(x - 70, y + 5, 51, 116);
    sign("MITER", x + 23, y - 16, 15, -.3);
  }

  function workshop(x, y, random) {
    block(x, y, 128, 74, 34, random, { roof: "ridge", detailed: true });
    block(x + 45, y + 17, 72, 40, 22, random, { detailed: true, shade: "#b9b9b9" });
    const garage = polygon([[x - 36, y - 22], [x + 2, y - 7], [x + 2, y + 15], [x - 36, y]]);
    paint(garage, "#747474", ink, 1.3);
    for (let i = 0; i < 7; i++) line([[x - 36, y - i * 3], [x + 2, y + 15 - i * 3]], "#d0d0d0", .7);
    sign("LADDER", x - 25, y - 28, 13, .35);
    sign("HIRING", x + 48, y + 5, 7, -.36);
  }

  function startupHouse(x, y, random) {
    block(x, y, 122, 72, 39, random, { roof: "ridge", detailed: true });
    block(x - 44, y + 13, 43, 30, 15, random, { detailed: true });
    block(x + 23, y - 50, 15, 12, 19, random);
    sign("Y COMBINATOR", x - 21, y - 17, 9, .35);
  }

  function office(x, y, random) {
    block(x - 34, y - 18, 100, 66, 52, random, { detailed: true, shade: "#a0a0a0" });
    block(x + 34, y, 118, 72, 56, random, { detailed: true, shade: "#a8a8a8" });
    block(x + 1, y + 25, 54, 35, 22, random, { detailed: true });
    sign("MICROSOFT", x + 44, y - 31, 11, -.31);
  }

  function theater(x, y, random) {
    block(x, y, 124, 76, 39, random, { detailed: true, shade: "#bcbcbc" });
    block(x + 16, y - 47, 49, 35, 15, random, { detailed: true, shade: "#999" });
    const marquee = polygon([[x - 61, y - 30], [x + 3, y - 7], [x + 55, y - 27], [x + 55, y - 10],
      [x + 3, y + 10], [x - 61, y - 14]]);
    paint(marquee, "#303030", "#151515", 1.2);
    for (let dx = -56; dx < 2; dx += 5) oval(x + dx, y - 18 + (dx + 56) * .37, 1, 1, paper, null);
    sign("ANIME", x - 28, y - 10, 15, .35);
    sign("CINEMA", x + 30, y - 8, 10, -.36);
  }

  const landmarkArt = { miter: miterSite, purdue: bellTower, ladder: workshop, yc: startupHouse, microsoft: office, anime: theater };
  function drawLandmark({ id, x, y, clearance: [width, depth] }, random) {
    const plot = polygon(footprint(x, y + 13, width * 1.9, depth * 1.35));
    paint(plot, "#ededece8", "#858585", .75);
    hatch(plot, [x - width, y - depth, width * 2, depth * 2], random, "#808080a5", 220, 3, -.92);
    landmarkArt[id](x, y, random);
  }

  function drawTracedCity() {
    ctx.fillStyle = "#f7f7f7";
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.save();
    ctx.scale(WORLD_WIDTH / traceSize[0], WORLD_HEIGHT / traceSize[1]);
    for (const [tone, path] of tracedPaths) {
      ctx.fillStyle = `rgb(${tone} ${tone} ${tone})`;
      ctx.fill(path, "evenodd");
    }
    ctx.restore();
  }

  // This reproduces Miter’s isometric symbol as inked polygons.
  function miterMark(x, y, scale, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    paint(polygon([[0, -13], [17, -3], [8.5, 2], [0, -3], [-8.5, 2], [-17, -3]]), null, color, 1.65);
    paint(polygon([[-17, -3], [-8.5, 2], [-8.5, 12], [-17, 7]]), null, color, 1.65);
    paint(polygon([[-8.5, 2], [0, -3], [0, 7], [-8.5, 12]]), color, color, 1.45);
    paint(polygon([[0, -3], [8.5, 2], [8.5, 12], [0, 7]]), null, color, 1.65);
    paint(polygon([[8.5, 2], [17, -3], [17, 7], [8.5, 12]]), color, color, 1.45);
    ctx.restore();
  }

  function traveler() {
    const random = seededRandom(1959);
    ctx.save();
    ctx.translate(1116, 590);
    ctx.scale(1.12, 1.12);
    const legs = new Path2D("M-38 76 Q-26 69 -15 83 L8 128 Q-5 150 -25 168 L-35 174 Q-38 169 -33 163 L-27 151 L-31 125 L-42 140 L-65 164 L-72 166 Q-78 164 -74 158 L-60 139 L-54 111Z");
    paint(legs, "#202020", "#f4f4f4", 2.5);
    paint(legs, null, "#171717", 1.2);
    hatch(legs, [-82, 67, 100, 110], random, "#9998", 210, 7, -1.9);
    paint(new Path2D("M-72 156 Q-69 159 -64 156 L-62 161 L-71 167 Q-85 171 -86 166 Q-84 163 -72 156Z M-34 165 L-26 166 L-27 174 Q-42 182 -48 179 Q-50 175 -34 165Z"), "#171717", "#eee", .8);
    const hands = new Path2D("M-132 -57 L-143 -70 Q-149 -77 -152 -86 L-158 -97 Q-158 -103 -153 -100 L-144 -88 L-146 -104 Q-145 -109 -142 -104 L-138 -88 L-136 -106 Q-132 -110 -131 -103 L-131 -86 L-126 -98 Q-122 -100 -122 -95 L-125 -82 L-119 -84 Q-113 -85 -116 -79 L-121 -71 L-113 -62Z M40 -87 L43 -103 L39 -119 Q39 -125 43 -123 L48 -115 L47 -134 Q50 -139 53 -132 L55 -115 L58 -139 Q62 -143 64 -137 L62 -115 L66 -132 Q70 -135 71 -130 L69 -110 L74 -120 Q78 -124 79 -119 L73 -102 L64 -88Z");
    paint(hands, "#e7e7e7", "#fcfcfc", 2.5);
    paint(hands, null, "#141414", 1.65);
    hatch(hands, [-165, -147, 248, 95], random, "#4949498f", 260, 3.5, -2);

    const coat = new Path2D("M-49 -31 Q-72 -40 -94 -54 L-114 -71 L-133 -55 Q-124 -29 -101 -11 Q-79 11 -50 17 Q-47 57 -54 87 L-48 120 Q-38 112 -32 120 Q-8 148 15 153 Q43 115 82 102 Q111 90 140 92 Q132 62 107 46 Q87 30 67 28 Q54 16 46 3 Q53 -14 62 -38 Q71 -64 68 -90 Q56 -96 41 -87 L38 -68 Q28 -52 15 -43 L3 -32Z");
    paint(coat, "#161616", "#f9f9f9", 2.3);
    paint(coat, null, "#0c0c0c", 1.3);
    const fabric = new Path2D("M-129 -53 Q-91 -9 -48 5 L-41 56 Q-18 77 -14 122 L5 145 Q20 113 33 108 L23 75 Q4 65 -9 31 L-37 -26 Q-91 -46 -112 -66Z M45 -84 Q59 -76 53 -55 Q48 -24 27 -7 L38 26 Q47 45 73 62 Q83 66 98 83 L131 86 Q108 45 63 33 Q45 9 46 2 Q53 -18 62 -40 Q69 -64 67 -87Z");
    paint(fabric, "#343434", null);
    hatch(coat, [-139, -96, 281, 251], random, "#9e9e9e55", 2600, 7, -1.7);
    const folds = [
      "M-114 -62 Q-99 -43 -82 -35 Q-70 -23 -51 -21", "M-123 -53 Q-109 -28 -83 -14 Q-66 -6 -52 -6",
      "M-101 -28 Q-73 -1 -49 7", "M-47 14 C-43 34 -33 52 -10 63", "M-41 30 Q-39 54 -28 73 Q-13 93 -6 113",
      "M-37 63 Q-35 94 -27 113", "M-29 83 Q-18 117 14 142", "M-6 5 Q9 28 16 50 Q24 79 57 96",
      "M42 -75 Q48 -63 41 -52 L23 -35", "M62 -85 Q64 -64 56 -52 L39 -24", "M25 -12 Q28 23 56 40",
      "M53 28 Q75 38 88 62", "M54 42 Q64 60 82 72 L115 86", "M33 95 Q42 108 44 112",
      "M-52 98 Q-44 107 -46 117", "M98 56 Q110 65 122 78",
    ];
    for (const fold of folds) paint(new Path2D(fold), null, "#d2d2d2", 1.2);
    for (const fold of folds.slice(0, 9)) {
      ctx.save();
      ctx.translate(2.5, 3.5);
      paint(new Path2D(fold), null, "#737373", .72);
      ctx.restore();
    }
    const collar = new Path2D("M-40 -34 Q-28 -46 -10 -46 Q12 -46 20 -32 L10 -21 Q-7 -10 -24 -13 L-49 -25Z");
    paint(collar, "#e6e6e6", "#151515", 2.4);
    hatch(collar, [-52, -49, 77, 41], random, "#555", 290, 4, -1.2);

    const scalp = new Path2D("M-25 -37 Q-38 -42 -35 -51 Q-39 -62 -31 -75 Q-23 -86 -6 -87 Q17 -90 25 -70 Q30 -57 23 -44 L13 -37 L8 -27 Q-8 -20 -19 -29Z");
    paint(scalp, "#c6c6c6", "#fafafa", 2.7);
    paint(scalp, null, "#181818", 1.55);
    const hair = new Path2D("M-27 -49 Q-31 -56 -36 -62 L-32 -65 L-42 -70 Q-35 -69 -30 -73 L-36 -79 Q-30 -78 -25 -79 L-30 -87 Q-24 -84 -16 -85 L-16 -92 Q-11 -88 -3 -91 L7 -97 L7 -91 Q15 -92 22 -94 L19 -87 L29 -86 L26 -80 L33 -77 Q28 -74 29 -69 L35 -64 L28 -62 Q28 -48 17 -42 L15 -46 Q9 -40 1 -39 L-2 -44 L-11 -40 L-13 -45 L-20 -42 L-22 -51Z");
    paint(hair, "#191919", "#f7f7f7", 2.1);
    paint(hair, null, "#202020", .8);
    hatch(hair, [-45, -97, 84, 58], random, "#c0c0c086", 380, 4.8, -2.6);
    line([[-31, -54], [-25, -55], [-24, -48]], "#141414", 1.7);
    line([[19, -51], [24, -53], [25, -49]], "#141414", 1.5);
    paint(new Path2D("M-29 -52 Q-35 -54 -33 -48 Q-30 -41 -26 -43 M23 -54 Q29 -57 28 -51 Q26 -44 22 -43"),
      null, "#393939", 1);
    paint(new Path2D("M-17 -41 Q-14 -34 -16 -27 M13 -42 Q8 -32 9 -28 M-20 -78 Q-5 -85 9 -90 M-22 -69 Q-5 -76 18 -82 M-26 -61 Q-13 -62 2 -70"),
      null, "#838383", .9);
    miterMark(0, 29, 1.13, -.34, "#efefef");
    miterMark(65, 73, .73, -.61, "#ededed");
    miterMark(-94, -30, .49, .69, "#e8e8e8");
    ctx.restore();
  }

  drawTracedCity();
  const random = seededRandom(2487);
  for (const landmark of [...landmarks].sort((a, b) => a.y - b.y)) {
    drawLandmark(landmark, random);
  }
  traveler();
}
