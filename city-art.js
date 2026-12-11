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
  { id: "email", name: "Post office", x: 172, y: 429, marker: [171, 374], clearance: [77, 39] },
  { id: "linkedin", name: "LinkedIn", x: 1441, y: 659, marker: [1441, 561], clearance: [80, 43] },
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
    anime: theater,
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
    // The gesture follows the source panel in its original crop coordinates.
    const artScaleX = WORLD_WIDTH / 825;
    const artScaleY = WORLD_HEIGHT / 619;
    ctx.save();
    ctx.translate(465 * artScaleX, 263 * artScaleY);
    ctx.scale(artScaleX / 3, artScaleY / 3);

    const leftHand = new Path2D("M155 245 C150 233 146 224 140 217 L138 197 Q137 193 133 194 L128 202 Q118 203 108 194 L89 182 Q83 181 81 185 L103 205 L86 197 Q80 195 79 200 L99 214 L80 208 Q74 209 79 214 L100 226 Q106 233 127 242 L141 261Z");
    const rightHand = new Path2D("M371 170 Q376 150 369 133 L355 113 Q351 106 357 104 L367 112 L369 82 Q371 75 375 79 L377 103 L384 81 Q389 75 392 82 L390 107 Q398 108 397 116 L394 141 Q399 149 400 164Z");
    for (const hand of [leftHand, rightHand]) {
      paint(hand, "#f6f6f6", "#343434", 2.05);
      hatch(hand, [70, 72, 343, 194], random, "#525252a0", 1500, 5, -2);
    }
    const handCreases = new Path2D("M112 216 Q119 221 120 230 M124 213 Q129 217 132 224 M380 116 Q375 126 380 133 M386 147 L389 157 M372 128 Q376 130 377 137");
    paint(handCreases, null, "#666", 1.4);

    const legs = new Path2D("M220 438 Q244 455 267 508 L249 614 Q248 633 238 642 L232 666 Q225 672 219 673 L215 646 Q204 640 204 625 L209 550Z M215 657 Q218 666 231 664 L235 677 Q227 696 196 707 Q187 710 186 703 L190 695 Q213 676 215 657Z");
    paint(legs, "#131313", "#f0f0f0", 2.3);
    paint(new Path2D("M208 606 Q213 629 222 634 M219 646 Q223 653 225 664 M197 689 Q206 685 212 681"), null, "#9c9c9c", 2);

    const cloak = new Path2D("M158 227 Q182 245 207 276 Q223 278 255 286 Q282 278 315 270 Q341 257 349 231 Q350 206 363 178 Q371 159 391 158 Q405 152 415 163 Q419 182 418 201 Q423 224 409 250 Q405 273 393 292 Q382 317 378 350 L379 373 Q396 389 422 410 Q439 429 462 443 Q491 453 517 467 Q543 478 566 498 Q585 513 594 534 Q558 526 527 550 Q491 578 463 588 Q424 600 398 620 Q356 655 334 697 Q307 661 281 623 Q266 601 251 568 Q238 547 224 523 Q211 493 215 466 Q218 429 219 396 Q193 386 167 370 Q126 347 120 316 Q132 311 137 292 L146 255Z");
    paint(cloak, "#0d0d0d", "#f6f6f6", 3);

    const shadows = [
      ["M125 312 Q154 331 185 353 Q213 374 252 389 Q230 390 216 383 Q193 382 153 353Z", "#242424"],
      ["M143 263 Q158 276 172 307 Q152 300 139 288Z", "#292929"],
      ["M220 418 Q232 459 249 490 Q264 524 285 540 Q273 547 258 529 Q237 503 221 466Z", "#252525"],
      ["M368 233 Q384 225 397 237 Q384 233 376 245 Q375 258 379 271 L365 255Z", "#353535"],
      ["M378 385 Q399 414 429 432 Q449 448 475 458 L492 472 Q458 466 424 447 Q387 418 377 412Z", "#262626"],
      ["M475 586 Q492 574 513 555 Q552 521 587 531 Q558 529 529 549 Q501 574 475 586Z", "#585858"],
      ["M281 611 Q304 636 326 675 L333 690 Q306 658 281 611Z", "#333"],
    ];
    for (const [shape, shade] of shadows) paint(new Path2D(shape), shade, null);
    const folds = new Path2D("M151 247 Q178 263 194 292 M176 281 Q182 301 185 322 M235 291 Q262 303 285 316 M224 394 Q249 401 269 413 M223 401 Q230 425 249 452 M225 479 Q241 510 267 533 M366 242 Q372 260 365 284 M375 298 Q371 324 372 356 M371 370 Q368 408 369 443 M459 453 Q479 456 495 470 M504 555 Q520 573 528 553");
    paint(folds, null, "#7b7b7b", 2.25);

    // Rear-facing hair, ears and nape replace the source character's head.
    const nape = new Path2D("M277 240 Q264 234 269 248 Q272 259 284 258 L289 277 Q300 283 313 279 L322 265 Q334 263 336 255 Q343 245 334 244 L327 229Z");
    paint(nape, "#dedede", "#181818", 2.8);
    paint(new Path2D("M272 244 Q280 243 283 252 M334 248 Q328 252 326 256 M288 261 Q296 261 298 265 M318 260 Q313 268 312 274"), null, "#595959", 1.5);
    hatch(nape, [264, 238, 75, 44], random, "#4545457a", 360, 4, -1.8);

    const hair = new Path2D("M275 241 Q268 235 268 226 Q258 226 251 220 Q263 220 269 214 Q258 214 250 206 Q267 209 277 198 Q272 197 264 191 Q284 194 293 187 L304 178 Q303 185 301 188 Q316 187 331 183 Q327 190 322 191 Q344 193 351 207 Q342 204 336 205 Q348 213 346 230 L338 224 Q341 236 330 248 L325 242 Q318 257 300 255 Q287 253 282 245 L279 252Z");
    paint(hair, "#131313", "#f8f8f8", 2.5);
    paint(hair, null, "#1b1b1b", 1.2);
    paint(new Path2D("M266 211 Q284 204 303 196 Q319 192 333 200 Q319 196 305 202 Q291 209 270 217Z M278 228 Q291 211 317 205 Q304 211 293 219 Q286 226 278 228Z M285 241 Q301 226 322 220 Q309 229 304 239 Q295 244 285 241Z M319 243 Q329 232 331 221 Q336 224 331 236Z"), "#929292", null);
    paint(new Path2D("M271 215 Q290 207 312 201 M294 216 Q313 208 328 210 M289 231 Q299 224 311 219 M305 245 Q317 236 322 229 M327 222 Q334 215 335 214"), null, "#e2e2e2", 1.55);
    paint(new Path2D("M270 247 L281 249 M326 248 L336 245"), null, "#252525", 2.5);
    const collar = new Path2D("M255 285 Q266 271 281 267 L292 276 Q315 273 326 264 L332 269 Q315 288 288 294 Q272 295 255 285Z");
    paint(collar, "#ddd", "#161616", 2);
    hatch(collar, [250, 263, 85, 35], random, "#414141a0", 340, 4, -1.7);

    miterMark(338, 519, 2.66, -.28, "#efefef");
    miterMark(354, 348, 1.63, -.76, "#ededed");
    miterMark(482, 464, 1.23, .32, "#e8e8e8");
    ctx.restore();
  }

  drawTracedCity();
  const random = seededRandom(2487);
  for (const landmark of [...landmarks].sort((a, b) => a.y - b.y)) {
    drawLandmark(landmark, random);
  }
  traveler();
}
