// Crops are percentages of the supplied panel. Each contains one existing plume.
const cloudRegions = [
  { x: 9, y: 47.5, width: 16, height: 21, period: 9.5, phase: 1.8 },
  { x: 32, y: 42.5, width: 14, height: 17.5, period: 8, phase: 4.1 },
  { x: 30, y: 65, width: 20, height: 24, period: 11, phase: 1.1 },
  { x: 82, y: 13.5, width: 15.5, height: 19, period: 9, phase: 3.6 },
  { x: 81.5, y: 32, width: 15, height: 19.5, period: 8.5, phase: 5.2 },
  { x: 81, y: 76, width: 16.5, height: 19.5, period: 10.5, phase: 7.1 },
];

export function createClouds(layer) {
  const samples = cloudRegions.map(({ x, y, width, height, period, phase }) => {
    const cloud = document.createElement("div");
    const sample = document.createElement("canvas");
    cloud.className = "cloud";
    cloud.style.left = `${x}%`;
    cloud.style.top = `${y}%`;
    cloud.style.width = `${width}%`;
    cloud.style.height = `${height}%`;
    cloud.style.setProperty("--billow-period", `${period}s`);
    cloud.style.setProperty("--billow-offset", `-${phase}s`);
    cloud.append(sample);
    layer.append(cloud);
    return { sample, x, y, width, height };
  });

  return (source) => {
    for (const { sample, x, y, width, height } of samples) {
      const cropWidth = source.width * width / 100;
      const cropHeight = source.height * height / 100;
      sample.width = Math.round(cropWidth);
      sample.height = Math.round(cropHeight);
      sample.getContext("2d").drawImage(source, source.width * x / 100, source.height * y / 100,
        cropWidth, cropHeight, 0, 0, sample.width, sample.height);
    }
  };
}
