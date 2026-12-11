import { REFERENCE_WIDTH, REFERENCE_HEIGHT } from "./city-art.js";

// Separate smoke contours from the source panel. Donors are city detail sampled for the ground beneath each contour.
const plumes = [
  {
    x: 113, y: 369, width: 128, height: 145, period: 9.5, donor: [26, 530], anchor: [84, 89],
    outline: "M137 384 Q142 374 159 380 Q182 370 194 392 Q211 383 214 403 Q221 422 211 437 Q226 445 219 461 Q230 471 224 485 Q235 496 226 506 Q213 504 208 491 Q182 498 164 485 Q145 487 137 475 Q120 471 120 450 Q113 438 121 420 Q115 408 130 398Z",
  },
  {
    x: 336, y: 331, width: 100, height: 113, period: 8, donor: [432, 203], anchor: [81, 90],
    outline: "M346 351 Q351 338 365 340 Q371 333 381 347 Q395 342 405 360 Q413 369 408 380 Q426 385 423 403 Q433 413 426 432 Q411 438 405 426 Q388 430 380 418 Q362 421 361 411 Q343 412 345 397 Q337 387 345 375 Q337 363 346 351Z",
  },
  {
    x: 274, y: 500, width: 201, height: 190, period: 11, donor: [13, 550], anchor: [17, 91],
    outline: "M350 533 Q366 518 390 516 Q406 505 425 512 Q441 507 452 522 Q461 528 458 544 Q473 551 466 568 Q466 586 446 593 Q438 609 419 606 Q407 622 391 616 Q388 634 370 631 Q367 643 344 644 Q333 664 319 660 Q314 677 298 682 Q284 688 279 675 Q275 662 290 651 Q282 639 291 632 Q296 615 313 613 Q321 601 340 599 Q334 585 341 576 Q333 558 350 533Z",
  },
  {
    x: 830, y: 116, width: 126, height: 150, period: 9, donor: [695, 63], anchor: [15, 87],
    outline: "M849 170 Q856 156 869 148 Q875 131 895 128 Q916 118 928 128 Q941 130 942 147 Q952 155 944 169 Q947 189 932 194 Q927 207 906 209 Q901 223 886 226 Q879 242 867 240 Q860 254 846 260 Q834 255 841 243 Q832 237 841 225 Q835 214 849 204 Q841 188 849 170Z",
  },
  {
    x: 829, y: 258, width: 104, height: 129, period: 8.5, donor: [710, 115], anchor: [18, 88],
    outline: "M838 302 Q839 285 855 278 Q863 265 879 267 Q893 258 909 271 Q925 274 924 289 Q934 304 917 318 Q917 330 903 337 Q907 347 890 349 Q889 363 876 365 Q872 376 854 382 Q842 381 840 367 Q830 360 840 348 Q827 335 840 324 Q832 314 838 302Z",
  },
  {
    x: 827, y: 568, width: 137, height: 137, period: 10.5, donor: [485, 530], anchor: [14, 84],
    outline: "M837 644 Q834 628 848 616 Q852 595 873 592 Q884 580 904 582 Q920 570 934 581 Q950 584 951 600 Q961 613 952 630 Q957 646 938 654 Q938 667 921 672 Q914 686 893 685 Q883 700 865 694 Q850 699 842 687 Q824 683 832 670 Q824 656 837 644Z",
  },
  {
    x: 635, y: 219, width: 84, height: 79, period: 8.6, donor: [542, 224], anchor: [14, 90],
    outline: "M643 278 Q643 264 657 265 Q654 254 668 252 Q673 240 685 241 Q688 231 696 232 Q699 224 707 226 Q716 230 714 239 Q718 250 708 254 Q706 267 696 267 Q693 280 682 278 Q677 286 665 283 Q654 295 646 287Z",
  },
  {
    x: 420, y: 346, width: 59, height: 58, period: 7.6, donor: [485, 362], anchor: [23, 86],
    outline: "M430 392 Q425 385 433 378 Q430 372 440 366 Q445 359 451 362 Q451 353 460 351 Q470 349 473 360 Q475 369 467 373 Q469 382 460 385 Q452 392 446 390 Q438 400 430 392Z",
  },
  {
    x: 421, y: 447, width: 95, height: 73, period: 9.6, donor: [526, 547], anchor: [21, 92],
    outline: "M432 505 Q428 496 442 492 Q444 485 454 487 Q455 480 465 481 Q463 468 474 468 Q473 458 484 455 Q493 453 497 464 Q505 463 508 472 Q511 485 499 489 Q496 502 485 500 Q481 510 470 505 Q465 514 453 508 Q444 516 432 505Z",
  },
  {
    x: 212, y: 340, width: 55, height: 68, period: 8.1, donor: [157, 558], anchor: [24, 85],
    outline: "M223 393 Q219 385 225 378 Q222 369 230 365 Q227 355 236 351 Q238 343 247 348 Q254 345 259 353 Q265 365 256 369 Q258 379 249 382 Q246 390 238 391 Q231 403 223 393Z",
  },
];

function createTile(layer, plume, className) {
  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.style.left = `${plume.x / REFERENCE_WIDTH * 100}%`;
  canvas.style.top = `${plume.y / REFERENCE_HEIGHT * 100}%`;
  canvas.style.width = `${plume.width / REFERENCE_WIDTH * 100}%`;
  canvas.style.height = `${plume.height / REFERENCE_HEIGHT * 100}%`;
  layer.append(canvas);
  return canvas;
}

function buildMask(mask, plume, density, repair) {
  const context = mask.getContext("2d");
  context.setTransform(density, 0, 0, density, -plume.x * density, -plume.y * density);
  context.filter = repair ? `blur(${1.1 * density}px)` : `blur(${.35 * density}px)`;
  context.fill(plume.path);

  if (repair) {
    context.lineJoin = "round";
    context.lineWidth = 5.5;
    context.stroke(plume.path);
  }
}

function sampleTile(source, tile, plume, mask, repair) {
  const density = source.width / REFERENCE_WIDTH;
  tile.width = mask.width = Math.round(plume.width * density);
  tile.height = mask.height = Math.round(plume.height * density);

  const [x, y] = repair ? plume.donor : [plume.x, plume.y];
  const context = tile.getContext("2d");
  context.drawImage(source, x * density, y * density, plume.width * density, plume.height * density,
    0, 0, tile.width, tile.height);
  buildMask(mask, plume, density, repair);
  context.globalCompositeOperation = "destination-in";
  context.drawImage(mask, 0, 0);
}

export function createClouds(layer) {
  const mask = document.createElement("canvas");
  const separated = plumes.map((plume) => ({
    ...plume,
    path: new Path2D(plume.outline),
    repairTile: createTile(layer, plume, "cloud-repair"),
  }));

  separated.forEach((plume, index) => {
    const cloud = createTile(layer, plume, "cloud");
    const [x, y] = plume.anchor;
    cloud.style.transformOrigin = `${x}% ${y}%`;
    cloud.style.setProperty("--billow-duration", `${plume.period}s`);
    cloud.style.setProperty("--billow-delay", `-${plume.period * ((index * .23) % 1)}s`);
    plume.cloud = cloud;
  });

  return (source) => {
    for (const plume of separated) {
      sampleTile(source, plume.repairTile, plume, mask, true);
      sampleTile(source, plume.cloud, plume, mask, false);
    }
  };
}
