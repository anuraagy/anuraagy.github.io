import { inkLayers, traceSize } from "./city-linework.js";

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 1200;

export const landmarks = [
  { id: "miter", name: "Miter", x: 978, y: 555, marker: [971, 388], clearance: [87, 46] },
  { id: "purdue", name: "Purdue", x: 470, y: 614, marker: [464, 424], clearance: [70, 52] },
  { id: "ladder", name: "Ladder", x: 335, y: 842, marker: [333, 758], clearance: [89, 46] },
  { id: "yc", name: "Y Combinator", x: 1256, y: 1025, marker: [1235, 938], clearance: [91, 52] },
  { id: "microsoft", name: "Microsoft", x: 1255, y: 362, marker: [1256, 279], clearance: [94, 45] },
  { id: "buildzoom", name: "BuildZoom", x: 674, y: 1025, marker: [668, 952], clearance: [81, 43] },
  { id: "id-me", name: "ID.me", x: 785, y: 378, marker: [786, 292], clearance: [73, 44] },
  { id: "email", name: "Post office", x: 172, y: 536, marker: [171, 468], clearance: [77, 39] },
  { id: "linkedin", name: "LinkedIn", x: 1441, y: 824, marker: [1441, 701], clearance: [80, 43] },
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

  function buildZoomOffice(x, y, random) {
    block(x, y + 3, 129, 68, 12, random, { detailed: true });
    block(x - 18, y - 8, 93, 58, 37, random, { roof: "ridge", detailed: true });
    block(x + 39, y + 5, 59, 37, 29, random, { detailed: true, shade: "#c2c2c2" });
    const blueprint = footprint(x + 43, y - 26, 24, 16);
    paint(polygon(blueprint), "#656565");
    const plan = blueprint.map((point) => pointBetween([x + 43, y - 26], point, .73));
    paint(polygon(plan), null, "#f0f0f0", .65);
    line([plan[1], plan[3]], "#e8e8e8", .58);
    sign("BUILDZOOM", x - 22, y - 20, 11, .35);
  }

  function identityOffice(x, y, random) {
    block(x, y + 5, 117, 64, 13, random, { detailed: true, shade: "#c5c5c5" });
    block(x - 13, y - 4, 85, 52, 49, random, { detailed: true, shade: "#b4b4b4" });
    block(x - 6, y - 51, 36, 30, 10, random);
    const canopy = footprint(x + 23, y - 11, 63, 27);
    paint(polygon(canopy), "#d9d9d9");
    for (const [px, py] of [canopy[0], canopy[3], canopy[2]]) {
      line([[px, py], [px, py + 17]], "#262626", 1.35);
    }
    sign("ID.me", x - 21, y - 35, 14, .33);
  }

  function postOffice(x, y, random) {
    block(x, y + 4, 119, 65, 14, random, { detailed: true, shade: "#b3b3b3" });
    block(x, y - 5, 106, 60, 28, random, { roof: "ridge", detailed: true });
    const steps = footprint(x - 20, y + 19, 53, 24);
    paint(polygon(steps), "#d5d5d5");
    for (let step = 1; step < 5; step++) {
      const t = step / 5;
      line([pointBetween(steps[0], steps[3], t), pointBetween(steps[1], steps[2], 1 - t)], "#787878", .65);
    }
    const envelope = [[x - 15, y - 25], [x - 2, y - 20], [x - 2, y - 13], [x - 15, y - 18]];
    paint(polygon(envelope), "#f1f1f1");
    line([envelope[0], [x - 9, y - 18], envelope[1]], "#323232", .62);
    sign("POST", x - 32, y - 25, 11, .33);
  }

  function linkedInOffice(x, y, random) {
    block(x, y + 8, 118, 66, 14, random, { detailed: true });
    block(x + 3, y, 81, 55, 74, random, { detailed: true, shade: "#b6b6b6" });
    block(x + 2, y - 76, 37, 26, 12, random);
    line([[x + 3, y - 96], [x + 3, y - 116]], "#343434", 1.25);
    line([[x - 3, y - 102], [x + 8, y - 106]], "#4b4b4b", .68);
    sign("in", x - 17, y - 48, 19, .35);
  }

  const landmarkArt = {
    miter: miterSite,
    purdue: bellTower,
    ladder: workshop,
    yc: startupHouse,
    microsoft: office,
    buildzoom: buildZoomOffice,
    "id-me": identityOffice,
    email: postOffice,
    linkedin: linkedInOffice,
  };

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

  drawTracedCity();
  const random = seededRandom(2487);
  for (const landmark of [...landmarks].sort((a, b) => a.y - b.y)) {
    drawLandmark(landmark, random);
  }
}
