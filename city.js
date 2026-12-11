import { drawCity, landmarks, REFERENCE_WIDTH, REFERENCE_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT } from "./city-art.js";
import { createClouds } from "./city-clouds.js";

const viewport = document.querySelector(".viewport");
const world = document.querySelector(".world");
const buildings = document.querySelector(".buildings");
const story = document.querySelector(".story");
const storyTitle = story.querySelector(".story-title");
const storyBody = story.querySelector(".story-body");
const closeButton = story.querySelector(".story-close");

let active;
let opener;
let hoverTimer;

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
  button.className = "building";
  button.type = "button";
  button.dataset.landmark = landmark.id;
  button.setAttribute("aria-label", landmark.name);
  button.setAttribute("aria-controls", "story");
  button.setAttribute("aria-expanded", "false");

  const x = landmark.outline.map(([px]) => px);
  const y = landmark.outline.map(([, py]) => py);
  const left = Math.min(...x);
  const top = Math.min(...y);
  const width = Math.max(...x) - left;
  const height = Math.max(...y) - top;
  const points = landmark.outline.map(([px, py]) => `${(px - left) / width * 100}% ${(py - top) / height * 100}%`);
  button.style.setProperty("--marker-x", `${(left + width / 2) / REFERENCE_WIDTH * 100}%`);
  button.style.setProperty("--marker-y", `${(top + height / 2) / REFERENCE_HEIGHT * 100}%`);
  button.style.setProperty("--hit-width", `${width / REFERENCE_WIDTH * 100}%`);
  button.style.setProperty("--hit-height", `${height / REFERENCE_HEIGHT * 100}%`);
  button.style.clipPath = `polygon(${points.join(", ")})`;
  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || story.contains(document.activeElement)) return;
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
  showStory(landmark, trigger);
}

viewport.addEventListener("click", (event) => {
  if (!event.target.closest("button")) hideStory();
});

closeButton.addEventListener("click", () => hideStory(true));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !story.hidden) hideStory(story.contains(document.activeElement));
});
window.addEventListener("hashchange", openLinkedStory);

const canvas = world.querySelector(".city-art");
const captureClouds = createClouds(world.querySelector(".clouds"));
let paintedWidth;

function renderPanel() {
  const cssWidth = world.getBoundingClientRect().width;
  if (!cssWidth) return;

  const width = Math.min(4096, Math.max(1600, Math.ceil(cssWidth * devicePixelRatio / 4) * 4));
  if (width !== paintedWidth) {
    canvas.width = width;
    canvas.height = width * WORLD_HEIGHT / WORLD_WIDTH;
    drawCity(canvas);
    captureClouds(canvas);
    paintedWidth = width;
  }

  positionStory();
}

new ResizeObserver(renderPanel).observe(viewport);
openLinkedStory();
