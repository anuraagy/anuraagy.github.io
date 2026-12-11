import { drawCity, landmarks, WORLD_WIDTH, WORLD_HEIGHT } from "./city-art.js";

const viewport = document.querySelector(".viewport");
const world = document.querySelector(".world");
const buildings = document.querySelector(".buildings");
const story = document.querySelector(".story");
const storyTitle = story.querySelector(".story-title");
const storyBody = story.querySelector(".story-body");
const storyNumber = story.querySelector(".story-number");
const closeButton = story.querySelector(".story-close");

let active;
let opener;
let hoverTimer;
let drag;
let viewCenter;

function numberOf(landmark) {
  return String(landmarks.indexOf(landmark) + 1).padStart(2, "0");
}

function panTo(x, y) {
  viewport.scrollTo({
    left: x / WORLD_WIDTH * world.clientWidth - viewport.clientWidth / 2,
    top: y / WORLD_HEIGHT * world.clientHeight - viewport.clientHeight / 2,
    behavior: "instant",
  });
}

function centerPanel() {
  const x = viewport.clientWidth < 650 ? 1095 : WORLD_WIDTH / 2;
  panTo(x, WORLD_HEIGHT * .48);
}

function positionStory() {
  if (story.hidden || !opener || viewport.clientWidth <= 600) return;

  const gap = 16;
  const rect = opener.getBoundingClientRect();
  const roomOnRight = viewport.clientWidth - rect.right - gap;
  const sideX = roomOnRight >= story.offsetWidth ? rect.right + gap : rect.left - story.offsetWidth - gap;
  const x = Math.max(gap, Math.min(sideX, viewport.clientWidth - story.offsetWidth - gap));
  const aboveCenter = rect.top - story.offsetHeight * .58;
  const y = Math.max(gap, Math.min(aboveCenter, viewport.clientHeight - story.offsetHeight - gap));
  story.style.setProperty("--story-x", `${x}px`);
  story.style.setProperty("--story-y", `${y}px`);
}

function showStory(landmark, trigger, focus = false) {
  if (active !== landmark) {
    opener?.setAttribute("aria-expanded", "false");
    active = landmark;
    storyTitle.textContent = landmark.name;
    storyNumber.textContent = numberOf(landmark);
    storyBody.replaceChildren(document.getElementById(landmark.id).content.cloneNode(true));
  }

  opener = trigger;
  opener.setAttribute("aria-expanded", "true");
  story.hidden = false;
  positionStory();
  if (focus) storyTitle.focus({ preventScroll: true });
}

function hideStory(restoreFocus = false) {
  clearTimeout(hoverTimer);
  if (story.hidden) return;
  story.hidden = true;
  active = undefined;
  opener?.setAttribute("aria-expanded", "false");
  if (restoreFocus) opener?.focus({ preventScroll: true });
}

function makeBuilding(landmark) {
  const button = document.createElement("button");
  const label = document.createElement("span");
  const name = document.createElement("span");
  const number = document.createElement("span");
  button.className = "building";
  button.type = "button";
  button.dataset.landmark = landmark.id;
  button.setAttribute("aria-controls", "story");
  button.setAttribute("aria-expanded", "false");
  label.className = "building-label";
  name.className = "marker-name";
  name.textContent = landmark.name;
  number.className = "marker-number";
  number.setAttribute("aria-hidden", "true");
  number.textContent = numberOf(landmark);
  label.append(number, name);
  button.append(label);

  const [x, y] = landmark.marker;
  const [radius] = landmark.clearance;
  button.style.setProperty("--marker-x", `${x / WORLD_WIDTH * 100}%`);
  button.style.setProperty("--marker-y", `${y / WORLD_HEIGHT * 100}%`);
  button.style.setProperty("--hit-width", `${radius * 1.6 / WORLD_WIDTH * 100}%`);
  button.style.setProperty("--hit-height", `${(landmark.y - y + 17) / WORLD_HEIGHT * 100}%`);
  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || drag || story.contains(document.activeElement)) return;
    hoverTimer = setTimeout(() => showStory(landmark, button), 160);
  });
  button.addEventListener("pointerleave", () => clearTimeout(hoverTimer));
  button.addEventListener("click", () => {
    clearTimeout(hoverTimer);
    showStory(landmark, button, true);
  });
  return button;
}

for (const landmark of landmarks) buildings.append(makeBuilding(landmark));

function openLinkedStory() {
  const landmark = landmarks.find(({ id }) => id === location.hash.slice(1));
  if (!landmark) return;
  const trigger = buildings.querySelector(`[data-landmark="${landmark.id}"]`);
  panTo(landmark.marker[0], landmark.marker[1] + 58);
  showStory(landmark, trigger);
}

viewport.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || event.pointerType !== "mouse" || event.target.closest("button")) return;
  clearTimeout(hoverTimer);
  drag = { id: event.pointerId, x: event.clientX + viewport.scrollLeft, y: event.clientY + viewport.scrollTop };
  viewport.setPointerCapture(event.pointerId);
  viewport.classList.add("dragging");
});

viewport.addEventListener("pointermove", (event) => {
  if (drag?.id !== event.pointerId) return;
  viewport.scrollTo({ left: drag.x - event.clientX, top: drag.y - event.clientY });
});

viewport.addEventListener("lostpointercapture", () => {
  drag = undefined;
  viewport.classList.remove("dragging");
});

viewport.addEventListener("click", (event) => {
  if (!event.target.closest("button")) hideStory();
});

viewport.addEventListener("scroll", () => {
  viewCenter = [
    (viewport.scrollLeft + viewport.clientWidth / 2) / world.clientWidth * WORLD_WIDTH,
    (viewport.scrollTop + viewport.clientHeight / 2) / world.clientHeight * WORLD_HEIGHT,
  ];
  positionStory();
}, { passive: true });

let viewportSize = [viewport.clientWidth, viewport.clientHeight];
new ResizeObserver(() => {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (width === viewportSize[0] && height === viewportSize[1]) return;
  viewportSize = [width, height];
  if (viewCenter) panTo(...viewCenter);
  else centerPanel();
  positionStory();
}).observe(viewport);

closeButton.addEventListener("click", () => hideStory(true));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !story.hidden) hideStory(story.contains(document.activeElement));
});
window.addEventListener("hashchange", openLinkedStory);

requestAnimationFrame(() => {
  centerPanel();
  openLinkedStory();
  const canvas = world.querySelector("canvas");
  canvas.width = Math.min(4096, Math.max(2400, Math.round(world.clientWidth * devicePixelRatio)));
  canvas.height = Math.round(canvas.width * WORLD_HEIGHT / WORLD_WIDTH);
  const paintPanel = () => drawCity(canvas);
  // Canvas storefront lettering should use the same font as the building labels.
  document.fonts.load('700 15px "Space Grotesk"').then(paintPanel, paintPanel);
});
