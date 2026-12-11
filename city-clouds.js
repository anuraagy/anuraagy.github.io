import { REFERENCE_WIDTH, REFERENCE_HEIGHT } from "./city-art.js";

// Bound the six plumes with their own contours. Motion fades to zero at each perimeter.
const plumes = [
  {
    x: 113, y: 369, width: 128, height: 145, period: 9.5,
    outline: "M137 384 Q142 374 159 380 Q182 370 194 392 Q211 383 214 403 Q221 422 211 437 Q226 445 219 461 Q230 471 224 485 Q235 496 226 506 Q213 504 208 491 Q182 498 164 485 Q145 487 137 475 Q120 471 120 450 Q113 438 121 420 Q115 408 130 398Z",
  },
  {
    x: 336, y: 331, width: 100, height: 113, period: 8,
    outline: "M346 351 Q351 338 365 340 Q371 333 381 347 Q395 342 405 360 Q413 369 408 380 Q426 385 423 403 Q433 413 426 432 Q411 438 405 426 Q388 430 380 418 Q362 421 361 411 Q343 412 345 397 Q337 387 345 375 Q337 363 346 351Z",
  },
  {
    x: 274, y: 500, width: 201, height: 190, period: 11,
    outline: "M350 533 Q366 518 390 516 Q406 505 425 512 Q441 507 452 522 Q461 528 458 544 Q473 551 466 568 Q466 586 446 593 Q438 609 419 606 Q407 622 391 616 Q388 634 370 631 Q367 643 344 644 Q333 664 319 660 Q314 677 298 682 Q284 688 279 675 Q275 662 290 651 Q282 639 291 632 Q296 615 313 613 Q321 601 340 599 Q334 585 341 576 Q333 558 350 533Z",
  },
  {
    x: 830, y: 116, width: 126, height: 150, period: 9,
    outline: "M849 170 Q856 156 869 148 Q875 131 895 128 Q916 118 928 128 Q941 130 942 147 Q952 155 944 169 Q947 189 932 194 Q927 207 906 209 Q901 223 886 226 Q879 242 867 240 Q860 254 846 260 Q834 255 841 243 Q832 237 841 225 Q835 214 849 204 Q841 188 849 170Z",
  },
  {
    x: 829, y: 258, width: 104, height: 129, period: 8.5,
    outline: "M838 302 Q839 285 855 278 Q863 265 879 267 Q893 258 909 271 Q925 274 924 289 Q934 304 917 318 Q917 330 903 337 Q907 347 890 349 Q889 363 876 365 Q872 376 854 382 Q842 381 840 367 Q830 360 840 348 Q827 335 840 324 Q832 314 838 302Z",
  },
  {
    x: 827, y: 568, width: 137, height: 137, period: 10.5,
    outline: "M837 644 Q834 628 848 616 Q852 595 873 592 Q884 580 904 582 Q920 570 934 581 Q950 584 951 600 Q961 613 952 630 Q957 646 938 654 Q938 667 921 672 Q914 686 893 685 Q883 700 865 694 Q850 699 842 687 Q824 683 832 670 Q824 656 837 644Z",
  },
];

function calculateDistances(mask, width, height) {
  const distances = new Uint16Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x;
      if (mask[index * 4 + 3] === 255) {
        distances[index] = 1 + Math.min(distances[index - 1], distances[index - width]);
      }
    }
  }

  for (let y = height - 2; y > 0; y--) {
    for (let x = width - 2; x > 0; x--) {
      const index = y * width + x;
      distances[index] = Math.min(distances[index], 1 + Math.min(distances[index + 1], distances[index + width]));
    }
  }

  return distances;
}

function capture(source, cloud) {
  const { x, y, width, height, canvas, outline } = cloud;
  const scale = Math.min(1.5, Math.max(.7, source.clientWidth / REFERENCE_WIDTH));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const scaleX = w / width;
  const scaleY = h / height;
  canvas.width = w;
  canvas.height = h;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  const sx = source.width / REFERENCE_WIDTH;
  const sy = source.height / REFERENCE_HEIGHT;
  context.drawImage(source, x * sx, y * sy, width * sx, height * sy, 0, 0, w, h);
  const original = context.getImageData(0, 0, w, h).data;
  context.clearRect(0, 0, w, h);
  context.setTransform(scaleX, 0, 0, scaleY, -x * scaleX, -y * scaleY);
  context.fill(outline);
  context.resetTransform();
  const mask = context.getImageData(0, 0, w, h).data;
  const distances = calculateDistances(mask, w, h);
  const output = context.createImageData(w, h);
  const feather = 14 * scale;
  const strength = Float32Array.from(distances, (distance) => Math.min(distance / feather, 1));

  for (let i = 0; i < mask.length; i += 4) {
    output.data[i + 3] = mask[i + 3];
  }

  return { context, original, output, strength, w, h, scale };
}

function billow(sample, phase) {
  const { context, original, output, strength, w, h, scale } = sample;

  for (let y = 0; y < h; y++) {
    const heightAlongPlume = y / h;
    const wave = phase - heightAlongPlume * 7;
    const rise = Math.sin(wave) * 7 * scale;
    const sway = Math.cos(wave + .7) * 4.1 * scale;
    const expansion = Math.sin(wave + 1.3) * .099;

    for (let x = 0; x < w; x++) {
      const index = y * w + x;
      const channel = 4 * index;
      if (!output.data[channel + 3]) continue;

      const amount = strength[index];
      const shiftedX = Math.max(0, Math.min(w - 1.001, x + (sway + (x - w / 2) * expansion) * amount));
      const shiftedY = Math.max(0, Math.min(h - 1.001, y + rise * amount));
      const left = Math.floor(shiftedX);
      const top = Math.floor(shiftedY);
      const dx = shiftedX - left;
      const dy = shiftedY - top;
      const sourceIndex = (top * w + left) * 4;
      const topTone = original[sourceIndex] * (1 - dx) + original[sourceIndex + 4] * dx;
      const bottomTone = original[sourceIndex + 4 * w] * (1 - dx) + original[sourceIndex + 4 * w + 4] * dx;
      const tone = topTone * (1 - dy) + bottomTone * dy;
      output.data[channel] = tone;
      output.data[channel + 1] = tone;
      output.data[channel + 2] = tone;
    }
  }

  context.putImageData(output, 0, 0);
}

export function createClouds(layer) {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const clouds = plumes.map((plume) => {
    const canvas = document.createElement("canvas");
    canvas.className = "cloud";
    canvas.style.left = `${plume.x / REFERENCE_WIDTH * 100}%`;
    canvas.style.top = `${plume.y / REFERENCE_HEIGHT * 100}%`;
    canvas.style.width = `${plume.width / REFERENCE_WIDTH * 100}%`;
    canvas.style.height = `${plume.height / REFERENCE_HEIGHT * 100}%`;
    layer.append(canvas);
    return { ...plume, canvas, outline: new Path2D(plume.outline) };
  });

  let samples = [];
  let frame;
  let lastPaint = 0;

  function animate(now) {
    if (now - lastPaint >= 1000 / 24) {
      samples.forEach((sample, index) => billow(sample, now / (clouds[index].period * 1000) * Math.PI * 2 + index));
      lastPaint = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    if (samples.length && !preference.matches && !document.hidden) {
      frame = requestAnimationFrame(animate);
    }
  }

  preference.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);

  return (source) => {
    samples = clouds.map((cloud) => capture(source, cloud));
    updateMotion();
  };
}
