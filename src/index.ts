import { groupHexColors, hexDistance } from "./oklab.js";

console.log(hexDistance("#3B82F6", "#1D4ED8"));

console.log(
  groupHexColors([
    "#D54F33",
    "#0534E4",
    "#98E752",
    "#BCA074",
    "#632794",
    "#8A5D88",
    "#DF5954",
    "#52C8BF",
    "#BF0239",
    "#3F9FE8",
    "#DDA9D2",
    "#85AD96",
  ]),
);
