export interface NamedColor {
  name: string;
  value: string;
}

export interface NamedColorGroup {
  title: string;
  colors: NamedColor[];
}

/** Curated CSS named colors for quick theme editing. */
export const NAMED_COLOR_GROUPS: NamedColorGroup[] = [
  {
    title: "Reds",
    colors: [
      { name: "Crimson", value: "crimson" },
      { name: "Firebrick", value: "firebrick" },
      { name: "Indian Red", value: "indianred" },
      { name: "Light Coral", value: "lightcoral" },
      { name: "Salmon", value: "salmon" },
      { name: "Tomato", value: "tomato" },
      { name: "Red", value: "red" },
      { name: "Dark Red", value: "darkred" },
      { name: "Maroon", value: "maroon" },
      { name: "Rose", value: "rose" },
    ],
  },
  {
    title: "Oranges & Yellows",
    colors: [
      { name: "Orange Red", value: "orangered" },
      { name: "Orange", value: "orange" },
      { name: "Dark Orange", value: "darkorange" },
      { name: "Coral", value: "coral" },
      { name: "Gold", value: "gold" },
      { name: "Goldenrod", value: "goldenrod" },
      { name: "Yellow", value: "yellow" },
      { name: "Khaki", value: "khaki" },
      { name: "Wheat", value: "wheat" },
      { name: "Amber", value: "#f59e0b" },
    ],
  },
  {
    title: "Greens",
    colors: [
      { name: "Lime Green", value: "limegreen" },
      { name: "Green", value: "green" },
      { name: "Dark Green", value: "darkgreen" },
      { name: "Forest Green", value: "forestgreen" },
      { name: "Sea Green", value: "seagreen" },
      { name: "Medium Sea Green", value: "mediumseagreen" },
      { name: "Spring Green", value: "springgreen" },
      { name: "Teal", value: "teal" },
      { name: "Dark Cyan", value: "darkcyan" },
      { name: "Emerald", value: "#10b981" },
    ],
  },
  {
    title: "Blues",
    colors: [
      { name: "Navy", value: "navy" },
      { name: "Midnight Blue", value: "midnightblue" },
      { name: "Dark Blue", value: "darkblue" },
      { name: "Royal Blue", value: "royalblue" },
      { name: "Blue", value: "blue" },
      { name: "Dodger Blue", value: "dodgerblue" },
      { name: "Deep Sky Blue", value: "deepskyblue" },
      { name: "Sky Blue", value: "skyblue" },
      { name: "Steel Blue", value: "steelblue" },
      { name: "Cornflower Blue", value: "cornflowerblue" },
    ],
  },
  {
    title: "Purples & Pinks",
    colors: [
      { name: "Indigo", value: "indigo" },
      { name: "Purple", value: "purple" },
      { name: "Rebecca Purple", value: "rebeccapurple" },
      { name: "Blue Violet", value: "blueviolet" },
      { name: "Medium Purple", value: "mediumpurple" },
      { name: "Orchid", value: "orchid" },
      { name: "Violet", value: "violet" },
      { name: "Plum", value: "plum" },
      { name: "Hot Pink", value: "hotpink" },
      { name: "Deep Pink", value: "deeppink" },
    ],
  },
  {
    title: "Neutrals",
    colors: [
      { name: "White", value: "white" },
      { name: "Snow", value: "snow" },
      { name: "Gainsboro", value: "gainsboro" },
      { name: "Silver", value: "silver" },
      { name: "Gray", value: "gray" },
      { name: "Dim Gray", value: "dimgray" },
      { name: "Slate Gray", value: "slategray" },
      { name: "Black", value: "black" },
      { name: "Charcoal", value: "#36454f" },
      { name: "Slate", value: "#64748b" },
    ],
  },
];

export const ALL_NAMED_COLORS: NamedColor[] = NAMED_COLOR_GROUPS.flatMap((g) => g.colors);
