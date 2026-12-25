// Where the ink of each capital sits in Anybody at weight 900, as shares of the font size.
// Stored here so the big names can be drawn at once, without waiting for the font to load
// and be measured. If anybody.woff2 changes, measure these again.
const INK = {
  // at 50% width: left edge, ink width. At 150% width: left edge, ink width.
  A: [0.0046, 0.3708, 0.0492, 1.0986],
  B: [0.0054, 0.3612, 0.0694, 0.9472],
  C: [0.0064, 0.3592, 0.0254, 1.0041],
  D: [0.0054, 0.3597, 0.0694, 0.9722],
  E: [0.0054, 0.2412, 0.0594, 0.8302],
  F: [0.0064, 0.2382, 0.0484, 0.7682],
  G: [0.0054, 0.3614, 0.0394, 0.9972],
  H: [0.0054, 0.3602, 0.0694, 0.9612],
  I: [0.0054, 0.1762, 0.1114, 0.2812],
  J: [0.0064, 0.3562, 0.0434, 0.9542],
  K: [0.0054, 0.3740, 0.0694, 0.9438],
  L: [0.0054, 0.2422, 0.0694, 0.7282],
  M: [0.0054, 0.5942, 0.0694, 1.2422],
  N: [0.0054, 0.4692, 0.0694, 1.0912],
  O: [0.0054, 0.3582, 0.0394, 1.0482],
  P: [0.0054, 0.3617, 0.0694, 0.9202],
  Q: [0.0054, 0.3582, 0.0394, 1.0482],
  R: [0.0054, 0.3710, 0.0694, 0.9543],
  S: [0.0060, 0.3631, 0.0474, 0.9832],
  T: [0.0054, 0.2992, 0.0624, 0.9432],
  U: [0.0064, 0.3612, 0.0654, 0.9932],
  V: [0.0056, 0.3759, 0.0407, 1.0297],
  W: [0.0045, 0.6020, 0.0266, 1.5448],
  X: [0.0016, 0.4008, -0.0003, 1.1025],
  Y: [0.0016, 0.3968, 0.0013, 1.1434],
  Z: [0.0064, 0.2422, 0.0494, 0.8722],
};

export const CAPITAL = 0.675; // height of a capital
export const BASELINE = 0.7775; // from the top of a line exactly one font size tall

// Letters grow evenly between the two widths.
export function ink(letter, percent) {
  const [left, width, wideLeft, wideWidth] = INK[letter];
  const along = (percent - 50) / 100;
  return { left: left + (wideLeft - left) * along, width: width + (wideWidth - width) * along };
}
