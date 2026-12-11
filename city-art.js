import { inkLayers, traceSize } from "./city-linework.js";

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 1200;
export const REFERENCE_WIDTH = 1000;
export const REFERENCE_HEIGHT = 750;

// Each hotspot follows a building in the supplied city rather than covering it with new art.
export const landmarks = [
  { id: "miter", name: "Miter", outline: [[625, 319], [630, 308], [643, 307], [654, 319], [654, 331], [646, 339], [633, 334]] },
  { id: "purdue", name: "Purdue", outline: [[383, 188], [392, 173], [401, 172], [411, 183], [414, 198], [410, 215], [401, 222], [389, 216], [383, 204]] },
  { id: "ladder", name: "Ladder", outline: [[269, 483], [283, 468], [305, 469], [318, 481], [314, 498], [300, 509], [281, 505], [270, 495]] },
  { id: "yc", name: "Y Combinator", outline: [[779, 592], [793, 582], [807, 576], [820, 587], [820, 603], [807, 614], [789, 611]] },
  { id: "microsoft", name: "Microsoft", outline: [[752, 202], [762, 190], [774, 191], [785, 202], [794, 214], [792, 229], [775, 239], [752, 223]] },
  { id: "buildzoom", name: "BuildZoom", outline: [[421, 622], [436, 609], [449, 613], [459, 628], [457, 652], [449, 661], [426, 653]] },
  { id: "id-me", name: "ID.me", outline: [[480, 217], [494, 204], [506, 207], [515, 216], [516, 229], [506, 237], [490, 232]] },
  { id: "email", name: "Post office", outline: [[78, 326], [91, 316], [105, 318], [113, 330], [114, 342], [100, 347], [85, 342]] },
  { id: "linkedin", name: "LinkedIn", outline: [[879, 480], [889, 472], [901, 477], [911, 488], [913, 510], [901, 521], [884, 515]] },
];

const tracedPaths = inkLayers.map(([tone, path]) => [tone, new Path2D(path)]);

export function drawCity(canvas) {
  const context = canvas.getContext("2d");
  context.fillStyle = "#f7f7f7";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.scale(canvas.width / traceSize[0], canvas.height / traceSize[1]);

  for (const [tone, path] of tracedPaths) {
    context.fillStyle = `rgb(${tone} ${tone} ${tone})`;
    context.fill(path, "evenodd");
  }

  context.restore();
}
