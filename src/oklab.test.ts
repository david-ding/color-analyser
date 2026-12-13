import { describe, it, expect } from "vitest";
import {
  hexToOKLAB,
  oklabToHex,
  hexToLinearRGB,
  linearRGBToOKLAB,
  oklabDistance,
  hexDistance,
  groupHexColors,
} from "./oklab.js";

describe("hexToLinearRGB", () => {
  it("parses 6-digit hex", () => {
    const rgb = hexToLinearRGB("#ff0000");
    expect(rgb.r).toBeCloseTo(1.0);
    expect(rgb.g).toBeCloseTo(0.0);
    expect(rgb.b).toBeCloseTo(0.0);
  });

  it("parses 3-digit hex", () => {
    const rgb = hexToLinearRGB("#f00");
    expect(rgb.r).toBeCloseTo(1.0);
    expect(rgb.g).toBeCloseTo(0.0);
    expect(rgb.b).toBeCloseTo(0.0);
  });

  it("applies sRGB to linear conversion", () => {
    // #808080 (50% gray) should not be 0.5 in linear space
    const rgb = hexToLinearRGB("#808080");
    expect(rgb.r).toBeLessThan(0.5);
    expect(rgb.r).toBeGreaterThan(0.2);
  });
});

describe("linearRGBToOKLAB", () => {
  it("white is L=1, a=0, b=0", () => {
    const oklab = linearRGBToOKLAB({ r: 1, g: 1, b: 1 });
    expect(oklab.L).toBeCloseTo(1.0, 4);
    expect(oklab.a).toBeCloseTo(0.0, 4);
    expect(oklab.b).toBeCloseTo(0.0, 4);
  });

  it("black is L=0, a=0, b=0", () => {
    const oklab = linearRGBToOKLAB({ r: 0, g: 0, b: 0 });
    expect(oklab.L).toBeCloseTo(0.0, 4);
    expect(oklab.a).toBeCloseTo(0.0, 4);
    expect(oklab.b).toBeCloseTo(0.0, 4);
  });

  it("neutral grays have a=0, b=0", () => {
    const oklab = linearRGBToOKLAB({ r: 0.5, g: 0.5, b: 0.5 });
    expect(oklab.a).toBeCloseTo(0.0, 4);
    expect(oklab.b).toBeCloseTo(0.0, 4);
  });

  it("primary red has positive a", () => {
    const oklab = linearRGBToOKLAB({ r: 1, g: 0, b: 0 });
    expect(oklab.a).toBeGreaterThan(0);
  });

  it("primary green has negative a", () => {
    const oklab = linearRGBToOKLAB({ r: 0, g: 1, b: 0 });
    expect(oklab.a).toBeLessThan(0);
  });

  it("primary blue has negative b", () => {
    const oklab = linearRGBToOKLAB({ r: 0, g: 0, b: 1 });
    expect(oklab.b).toBeLessThan(0);
  });
});

describe("hexToOKLAB", () => {
  it("known reference values", () => {
    // Values from Björn Ottosson's OKLAB reference
    const red = hexToOKLAB("#ff0000");
    expect(red.L).toBeCloseTo(0.628, 3);
    expect(red.a).toBeCloseTo(0.2249, 3);
    expect(red.b).toBeCloseTo(0.1258, 3);

    const green = hexToOKLAB("#00ff00");
    expect(green.L).toBeCloseTo(0.8664, 3);
    expect(green.a).toBeCloseTo(-0.2339, 3);
    expect(green.b).toBeCloseTo(0.1795, 3);

    const blue = hexToOKLAB("#0000ff");
    expect(blue.L).toBeCloseTo(0.452, 3);
    expect(blue.a).toBeCloseTo(-0.0325, 3);
    expect(blue.b).toBeCloseTo(-0.3115, 3);

    const emerald = hexToOKLAB("#0e5352");
    expect(emerald.L).toBeCloseTo(0.4024, 3);
    expect(emerald.a).toBeCloseTo(-0.0622, 3);
    expect(emerald.b).toBeCloseTo(-0.0148, 3);
  });

  it("handles 3-digit hex", () => {
    const rgb3 = hexToOKLAB("#abc");
    const rgb6 = hexToOKLAB("#aabbcc");
    expect(rgb3.L).toBeCloseTo(rgb6.L, 4);
    expect(rgb3.a).toBeCloseTo(rgb6.a, 4);
    expect(rgb3.b).toBeCloseTo(rgb6.b, 4);
  });

  it("handles uppercase hex", () => {
    const lower = hexToOKLAB("#ff8800");
    const upper = hexToOKLAB("#FF8800");
    expect(lower).toEqual(upper);
  });
});

describe("round-trip: hex -> oklab -> hex", () => {
  const testColors = [
    "#ff0000",
    "#00ff00",
    "#0000ff",
    "#ffffff",
    "#000000",
    "#808080",
    "#ff8800",
    "#123456",
    "#abcdef",
    "#fedcba",
  ];

  for (const hex of testColors) {
    it(`round-trips ${hex}`, () => {
      const oklab = hexToOKLAB(hex);
      const back = oklabToHex(oklab);
      expect(back.toLowerCase()).toBe(hex.toLowerCase());
    });
  }
});

describe("OKLAB properties", () => {
  it("L is monotonic with luminance", () => {
    const black = hexToOKLAB("#000000");
    const gray = hexToOKLAB("#808080");
    const white = hexToOKLAB("#ffffff");
    expect(black.L).toBeLessThan(gray.L);
    expect(gray.L).toBeLessThan(white.L);
  });

  it("opposite hues have opposite a/b signs", () => {
    const red = hexToOKLAB("#ff0000");
    const cyan = hexToOKLAB("#00ffff");
    expect(red.a).toBeGreaterThan(0);
    expect(cyan.a).toBeLessThan(0);
    expect(red.b).toBeGreaterThan(0);
    expect(cyan.b).toBeLessThan(0);
  });
});

describe("oklabDistance", () => {
  it("identical colors have distance 0", () => {
    const c1 = hexToOKLAB("#ff8800");
    const c2 = hexToOKLAB("#ff8800");
    expect(oklabDistance(c1, c2)).toBe(0);
  });

  it("distance is symmetric", () => {
    const c1 = hexToOKLAB("#ff0000");
    const c2 = hexToOKLAB("#00ff00");
    expect(oklabDistance(c1, c2)).toBeCloseTo(oklabDistance(c2, c1), 10);
  });

  it("white to black distance is 1", () => {
    const white = hexToOKLAB("#ffffff");
    const black = hexToOKLAB("#000000");
    expect(oklabDistance(white, black)).toBeCloseTo(1.0, 4);
  });

  it("red to green distance", () => {
    const red = hexToOKLAB("#ff0000");
    const green = hexToOKLAB("#00ff00");
    const dist = oklabDistance(red, green);
    expect(dist).toBeGreaterThan(0.5);
    expect(dist).toBeLessThan(1.0);
  });

  it("similar colors have small distance", () => {
    const c1 = hexToOKLAB("#ff8800");
    const c2 = hexToOKLAB("#ff8900");
    expect(oklabDistance(c1, c2)).toBeLessThan(0.01);
  });

  it("triangle inequality holds", () => {
    const a = hexToOKLAB("#ff0000");
    const b = hexToOKLAB("#00ff00");
    const c = hexToOKLAB("#0000ff");
    const ab = oklabDistance(a, b);
    const bc = oklabDistance(b, c);
    const ac = oklabDistance(a, c);
    expect(ac).toBeLessThanOrEqual(ab + bc + 1e-10);
  });
});

describe("hexDistance", () => {
  it("identical hex colors have distance 0", () => {
    expect(hexDistance("#ff8800", "#ff8800")).toBe(0);
  });

  it("is symmetric", () => {
    expect(hexDistance("#ff0000", "#00ff00")).toBeCloseTo(
      hexDistance("#00ff00", "#ff0000"),
      10
    );
  });

  it("white to black distance is 1", () => {
    expect(hexDistance("#ffffff", "#000000")).toBeCloseTo(1.0, 4);
  });

  it("works with 3-digit hex", () => {
    expect(hexDistance("#abc", "#aabbcc")).toBe(0);
  });

  it("works with uppercase hex", () => {
    expect(hexDistance("#FF0000", "#ff0000")).toBe(0);
  });

  it("similar colors have small distance", () => {
    expect(hexDistance("#ff8800", "#ff8900")).toBeLessThan(0.01);
  });

  it("red to green distance matches oklabDistance", () => {
    const viaHex = hexDistance("#ff0000", "#00ff00");
    const viaOKLAB = oklabDistance(hexToOKLAB("#ff0000"), hexToOKLAB("#00ff00"));
    expect(viaHex).toBeCloseTo(viaOKLAB, 10);
  });
});

describe("groupHexColors", () => {
  it("empty array returns empty groups", () => {
    expect(groupHexColors([])).toEqual([]);
  });

  it("single color returns one group", () => {
    expect(groupHexColors(["#ff0000"])).toEqual([ ["#ff0000"] ]);
  });

  it("identical colors grouped together", () => {
    const groups = groupHexColors(["#ff0000", "#ff0000", "#ff0000"]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveLength(3);
  });

  it("similar colors grouped with default threshold", () => {
    // These are very similar oranges
    const groups = groupHexColors(["#ff8800", "#ff8900", "#ff8700"]);
    expect(groups).toHaveLength(1);
  });

  it("distinct colors form separate groups with low threshold", () => {
    const groups = groupHexColors(["#ff0000", "#00ff00", "#0000ff"], 0.1);
    expect(groups).toHaveLength(3);
  });

  it("all colors grouped with high threshold", () => {
    const groups = groupHexColors(["#ff0000", "#00ff00", "#0000ff"], 10);
    expect(groups).toHaveLength(1);
  });

  it("preserves input order within groups", () => {
    const colors = ["#ff0000", "#00ff00", "#ff0001", "#00ff01"];
    const groups = groupHexColors(colors, 0.1);
    // First two are far apart, last two are close to first two respectively
    expect(groups[0]).toEqual(["#ff0000", "#ff0001"]);
    expect(groups[1]).toEqual(["#00ff00", "#00ff01"]);
  });

  it("custom threshold works", () => {
    const colors = ["#ff0000", "#ff1100", "#ff2200"];
    const groupsTight = groupHexColors(colors, 0.001);
    const groupsLoose = groupHexColors(colors, 0.1);
    expect(groupsTight.length).toBeGreaterThan(groupsLoose.length);
  });
});
