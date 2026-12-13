/**
 * Convert hex color to OKLAB color space
 * Based on: https://bottosson.github.io/posts/oklab/
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface OKLAB {
  L: number;
  a: number;
  b: number;
}

/** Parse hex string (#RRGGBB or #RGB) to linear RGB [0,1] */
export function hexToLinearRGB(hex: string): RGB {
  const clean = hex.replace("#", "");
  const isShort = clean.length === 3;
  const r =
    parseInt(isShort ? clean[0] + clean[0] : clean.slice(0, 2), 16) / 255;
  const g =
    parseInt(isShort ? clean[1] + clean[1] : clean.slice(2, 4), 16) / 255;
  const b =
    parseInt(isShort ? clean[2] + clean[2] : clean.slice(4, 6), 16) / 255;

  // sRGB to linear RGB
  const toLinear = (c: number) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return { r: toLinear(r), g: toLinear(g), b: toLinear(b) };
}

/** Convert linear RGB to OKLAB */
export function linearRGBToOKLAB(rgb: RGB): OKLAB {
  // Linear RGB to LMS (cone responses)
  const l = Math.cbrt(
    0.4122214708 * rgb.r + 0.5363325363 * rgb.g + 0.0514459929 * rgb.b,
  );
  const m = Math.cbrt(
    0.2119034982 * rgb.r + 0.6806995451 * rgb.g + 0.1073969566 * rgb.b,
  );
  const s = Math.cbrt(
    0.0883024619 * rgb.r + 0.2817188376 * rgb.g + 0.6299787005 * rgb.b,
  );

  // LMS to OKLAB
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** Main function: hex string to OKLAB */
export function hexToOKLAB(hex: string): OKLAB {
  const linearRGB = hexToLinearRGB(hex);
  return linearRGBToOKLAB(linearRGB);
}

/** Euclidean distance between two OKLAB colors (perceptual difference) */
export function oklabDistance(c1: OKLAB, c2: OKLAB): number {
  const dL = c1.L - c2.L;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

/** Convenience: perceptual distance between two hex colors */
export function hexDistance(hex1: string, hex2: string): number {
  return oklabDistance(hexToOKLAB(hex1), hexToOKLAB(hex2));
}

/** Group hex colors by perceptual similarity */
export function groupHexColors(colors: string[], threshold = 0.05): string[][] {
  const groups: string[][] = [];

  for (const color of colors) {
    let placed = false;
    for (const group of groups) {
      // Compare to first color in group (representative)
      if (hexDistance(color, group[0]) < threshold) {
        group.push(color);
        placed = true;
        break;
      }
    }
    if (!placed) {
      groups.push([color]);
    }
  }

  return groups;
}

/** Optional: OKLAB back to hex (for round-trip testing) */
export function oklabToHex(oklab: OKLAB): string {
  // OKLAB to LMS
  const l = Math.pow(
    oklab.L + 0.3963377774 * oklab.a + 0.2158037573 * oklab.b,
    3,
  );
  const m = Math.pow(
    oklab.L - 0.1055613458 * oklab.a - 0.0638541728 * oklab.b,
    3,
  );
  const s = Math.pow(
    oklab.L - 0.0894841775 * oklab.a - 1.291485548 * oklab.b,
    3,
  );

  // LMS to linear RGB
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  // Linear RGB to sRGB
  const toSRGB = (c: number) =>
    c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  const clamp = (c: number) => Math.max(0, Math.min(1, c));

  const sr = Math.round(clamp(toSRGB(r)) * 255);
  const sg = Math.round(clamp(toSRGB(g)) * 255);
  const sb = Math.round(clamp(toSRGB(b)) * 255);

  return `#${sr.toString(16).padStart(2, "0")}${sg.toString(16).padStart(2, "0")}${sb.toString(16).padStart(2, "0")}`;
}
