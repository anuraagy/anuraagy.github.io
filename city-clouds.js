import { REFERENCE_WIDTH, REFERENCE_HEIGHT } from "./city-art.js";

// The start and end points follow the existing smoke trails in the source panel.
const plumes = [
  { from: [222, 499], to: [161, 405], radius: 37, period: 6.9 },
  { from: [421, 428], to: [367, 354], radius: 24, period: 5.8 },
  { from: [300, 666], to: [405, 545], radius: 41, period: 7.7 },
  { from: [844, 247], to: [902, 149], radius: 35, period: 6.4 },
  { from: [847, 373], to: [883, 282], radius: 32, period: 6.2 },
  { from: [843, 685], to: [912, 602], radius: 38, period: 7.1 },
];

const tau = Math.PI * 2;
const curlSpacing = [0, .19, .46, .74];
const lobes = [1.38, 1.21, 1.45, 1.19, 1.37, 1.15, 1.3];

function smoothstep(start, stop, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (stop - start)));
  return t * t * (3 - 2 * t);
}

function smokeOutline(context, variant, age) {
  const step = tau / lobes.length;
  const rotation = variant * .29;
  const point = (angle, radius) => [Math.cos(angle) * radius, Math.sin(angle) * radius * .86];
  const valley = (index) => point(rotation + index * step, .83 + Math.sin(index * 2.14 + variant) * .085);

  context.beginPath();
  context.moveTo(...valley(0));

  for (let index = 0; index < lobes.length; index++) {
    const angle = rotation + index * step;
    const swell = lobes[index] + Math.sin(variant * 2.1 + index * 3.37 + age * 4) * .16;
    context.bezierCurveTo(
      ...point(angle + step * .19, swell),
      ...point(angle + step * .78, swell - .025),
      ...valley((index + 1) % lobes.length),
    );
  }

  context.closePath();
}

function drawCurl(context, x, y, radius, age, variant) {
  const opacity = smoothstep(0, .21, age) * (1 - smoothstep(.58, 1, age));

  context.save();
  context.translate(x, y);
  context.rotate(.18 * Math.sin(age * 5 + variant));
  context.scale(radius, radius);
  context.globalAlpha = opacity;
  context.lineCap = "round";
  context.lineJoin = "round";

  smokeOutline(context, variant, age);
  const tone = context.createLinearGradient(0, -.55, .18, .86);
  tone.addColorStop(0, "#fafafa");
  tone.addColorStop(.78, "#f8f8f8");
  tone.addColorStop(1, "#e6e6e6");
  context.fillStyle = tone;
  context.fill();
  context.lineWidth = .86 / radius;
  context.strokeStyle = "#777";
  context.stroke();
  context.clip();

  // Broken contour lines and short hatch strokes give the moving puffs the panel's ink texture.
  context.beginPath();
  const curve = Math.sin(variant * 1.14) * .19;
  context.moveTo(-.58, -.03 + curve);
  context.bezierCurveTo(-.59, -.33, -.28, -.59 + curve, -.11, -.37);
  context.moveTo(.22, -.33 - curve);
  context.bezierCurveTo(.39, -.49, .6, -.14 + curve, .44, .03);
  context.moveTo(-.43, .35 - curve);
  context.bezierCurveTo(-.23, .59, -.05, .55, .07, .36 + curve);
  context.lineWidth = .68 / radius;
  context.strokeStyle = "#8c8c8c";
  context.stroke();

  context.beginPath();
  for (let i = 0; i < 6; i++) {
    const offset = i * .115;
    context.moveTo(-.46 + offset, .72 + Math.sin(i * .51) * .08);
    context.lineTo(-.34 + offset, .57 + Math.sin(i * .51) * .08);
  }
  context.lineWidth = .57 / radius;
  context.strokeStyle = "#aaa";
  context.stroke();
  context.restore();
}

function createPlume(layer, { from, to, radius, period }) {
  const padding = radius * 1.35;
  const left = Math.max(0, Math.min(from[0], to[0]) - padding);
  const top = Math.max(0, Math.min(from[1], to[1]) - padding);
  const width = Math.min(REFERENCE_WIDTH, Math.max(from[0], to[0]) + padding) - left;
  const height = Math.min(REFERENCE_HEIGHT, Math.max(from[1], to[1]) + padding) - top;
  const canvas = document.createElement("canvas");
  canvas.className = "cloud";
  canvas.style.left = `${left / REFERENCE_WIDTH * 100}%`;
  canvas.style.top = `${top / REFERENCE_HEIGHT * 100}%`;
  canvas.style.width = `${width / REFERENCE_WIDTH * 100}%`;
  canvas.style.height = `${height / REFERENCE_HEIGHT * 100}%`;
  layer.append(canvas);

  const context = canvas.getContext("2d");

  return {
    resize(density) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    },
    draw(elapsed, index) {
      context.clearRect(0, 0, width, height);
      const clock = elapsed / period + index * .31;
      const ages = curlSpacing.map((offset, puff) => ({ age: (clock + offset) % 1, puff }))
        .sort((a, b) => b.age - a.age);

      for (const { age, puff } of ages) {
        const progress = age ** 1.03;
        const drift = Math.sin(age * 5.6 + puff * 1.73) * 11 * progress;
        const x = from[0] + (to[0] - from[0]) * progress + drift - left;
        const y = from[1] + (to[1] - from[1]) * progress - top;
        const size = radius * (.13 + .88 * age ** .76) * (.91 + .09 * Math.sin(index * 1.71 + puff * 2.6));
        drawCurl(context, x, y, size, age, index * 1.29 + puff);
      }
    },
  };
}

export function createClouds(layer) {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const clouds = plumes.map((plume) => createPlume(layer, plume));
  let frame;
  let lastPaint = 0;
  let ready = false;

  function animate(now) {
    if (now - lastPaint >= 1000 / 30) {
      clouds.forEach((cloud, index) => cloud.draw(now / 1000, index));
      lastPaint = now;
    }

    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    if (ready && !preference.matches && !document.hidden) {
      frame = requestAnimationFrame(animate);
    }
  }

  preference.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);

  return (source) => {
    clouds.forEach((cloud) => cloud.resize(source.width / REFERENCE_WIDTH));
    ready = true;
    updateMotion();
  };
}
