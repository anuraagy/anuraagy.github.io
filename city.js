import { drawCity, landmarks, WORLD_WIDTH, WORLD_HEIGHT } from "./city-art.js";

const viewport = document.querySelector(".viewport");
const world = document.querySelector(".world");
const buildings = document.querySelector(".buildings");
const legend = document.querySelector(".legend");
const story = document.querySelector(".story");
const storyTitle = story.querySelector(".story-title");
const storyBody = story.querySelector(".story-body");
const storyNumber = story.querySelector(".story-number");
const closeButton = story.querySelector(".story-close");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let active;
let opener;
let hoverTimer;
let drag;
let viewCenter;

function numberOf(landmark) {
  return String(landmarks.indexOf(landmark) + 1).padStart(2, "0");
}

function panTo(x, y, smooth = false) {
  viewport.scrollTo({
    left: x / WORLD_WIDTH * world.clientWidth - viewport.clientWidth / 2,
    top: y / WORLD_HEIGHT * world.clientHeight - viewport.clientHeight / 2,
    behavior: smooth && !reducedMotion.matches ? "smooth" : "instant",
  });
}

function recenter(smooth = false) {
  const x = viewport.clientWidth < 650 ? 1080 : WORLD_WIDTH / 2;
  panTo(x, WORLD_HEIGHT * .48, smooth);
}

function setExpanded() {
  for (const button of document.querySelectorAll("[data-landmark]")) {
    button.setAttribute("aria-expanded", String(button.dataset.landmark === active?.id));
  }
}

function showStory(landmark, trigger, focus = false) {
  if (active !== landmark) {
    storyTitle.textContent = landmark.name;
    storyNumber.textContent = numberOf(landmark);
    storyBody.replaceChildren(document.getElementById(landmark.id).content.cloneNode(true));
    active = landmark;
    setExpanded();
  }

  opener = trigger;
  story.hidden = false;
  if (focus) storyTitle.focus({ preventScroll: true });
}

function hideStory(restoreFocus = false) {
  clearTimeout(hoverTimer);
  if (story.hidden) return;
  story.hidden = true;
  active = undefined;
  setExpanded();
  if (restoreFocus) opener?.focus({ preventScroll: true });
}

function makeButton(landmark, onMap) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.landmark = landmark.id;
  button.setAttribute("aria-controls", "story");
  button.setAttribute("aria-expanded", "false");
  const number = document.createElement("span");
  number.setAttribute("aria-hidden", "true");
  number.textContent = numberOf(landmark);
  const name = document.createTextNode(landmark.name);

  if (onMap) {
    const label = document.createElement("span");
    const nameWrap = document.createElement("span");
    label.className = "building-label";
    nameWrap.className = "marker-name";
    number.className = "marker-number";
    nameWrap.append(name);
    label.append(number, nameWrap);
    button.className = "building";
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
  } else {
    number.className = "legend-number";
    button.append(number, name);
  }

  button.addEventListener("click", () => {
    clearTimeout(hoverTimer);
    if (!onMap) panTo(landmark.marker[0], landmark.marker[1] + 58, true);
    showStory(landmark, button, true);
  });
  return button;
}

for (const landmark of landmarks) {
  buildings.append(makeButton(landmark, true));
  legend.append(makeButton(landmark, false));
}

function openLinkedStory() {
  const hash = location.hash.slice(1);
  const landmark = landmarks.find(({ id }) => id === hash);
  if (!landmark) return;
  const trigger = legend.querySelector(`[data-landmark="${landmark.id}"]`);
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

viewport.addEventListener("scroll", () => {
  viewCenter = [
    (viewport.scrollLeft + viewport.clientWidth / 2) / world.clientWidth * WORLD_WIDTH,
    (viewport.scrollTop + viewport.clientHeight / 2) / world.clientHeight * WORLD_HEIGHT,
  ];
}, { passive: true });

let viewportSize = [viewport.clientWidth, viewport.clientHeight];
new ResizeObserver(() => {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (width === viewportSize[0] && height === viewportSize[1]) return;
  viewportSize = [width, height];
  if (viewCenter) panTo(...viewCenter);
  else recenter();
}).observe(viewport);

closeButton.addEventListener("click", () => hideStory(true));
document.querySelector(".recenter").addEventListener("click", () => {
  hideStory();
  recenter(true);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !story.hidden) hideStory(story.contains(document.activeElement));
});
window.addEventListener("hashchange", openLinkedStory);

requestAnimationFrame(() => {
  recenter();
  openLinkedStory();
  const canvas = world.querySelector("canvas");
  const paintPanel = () => drawCity(canvas);
  // Canvas storefront lettering should use the same font as the map controls.
  document.fonts.load('700 15px "Space Grotesk"').then(paintPanel, paintPanel);
});
