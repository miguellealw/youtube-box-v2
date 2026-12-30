// iOS only shows a startup image whose pixel size matches the device exactly.
// [width, height, pixel ratio] in portrait points.
const iPhones = [
  [440, 956, 3],
  [430, 932, 3],
  [428, 926, 3],
  [420, 912, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [402, 874, 3],
  [393, 852, 3],
  [390, 844, 3],
  [375, 812, 3],
  [375, 667, 2],
  [320, 568, 2],
]
const iPads = [
  [1032, 1376, 2],
  [1024, 1366, 2],
  [834, 1210, 2],
  [834, 1194, 2],
  [834, 1112, 2],
  [820, 1180, 2],
  [810, 1080, 2],
  [768, 1024, 2],
  [744, 1133, 2],
]

const screens = [
  ...[...iPhones, ...iPads].map((device) => ({
    device,
    orientation: "portrait",
  })),
  ...iPads.map((device) => ({ device, orientation: "landscape" })),
]

export const splashImages = screens.flatMap(
  ({ device: [w, h, ratio], orientation }) =>
    (["light", "dark"] as const).map((scheme) => {
      const [width, height] = (
        orientation === "portrait" ? [w, h] : [h, w]
      ).map((n) => n * ratio)
      return {
        file: `${width}x${height}-${scheme}.png`,
        width,
        height,
        scheme,
        media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${orientation}) and (prefers-color-scheme: ${scheme})`,
      }
    }),
)
