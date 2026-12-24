// The logo is one word, Prince. The P is made of two shapes, a bar and a round part.
// Units are css pixels at navbar size. The word is 82 wide and 20 tall, its top left corner is 0,0.
// Everything sits on a 2px grid: bars are 4 wide, the gap in the P is 2, small letters are 14 tall.
// "rince" is not a font. It is drawn for this logo from the same parts as the P: straight bars, circles and flat cuts.
// Used by the navbar and the tab icon, so the two can never drift apart.
export const LOGO_W = 82;
export const LOGO_H = 20;
export const LOGO_P = "M0 0H4V20H0ZM6 0H10A6 6 0 0 1 10 12H6Z";
export const LOGO_RINCE =
  "M18 6H22V6.94C23 6.36 24.16 6.02 25.4 6V6H26V9.5H25.5C23.57 9.5 22 11.07 22 13V20H18ZM28 6H32V20H28ZM28 0H32V4H28ZM36 6H40V7.02C41.01 6.37 42.21 6 43.5 6C47.06 6 49.95 8.86 50 12.4H50V20H46V12.5C46 10.84 44.66 9.5 43 9.5C41.34 9.5 40 10.84 40 12.5V20H36ZM65.71 11H61.46C60.92 10.09 60.02 9.5 59 9.5C57.34 9.5 56 11.07 56 13C56 14.93 57.34 16.5 59 16.5C60.02 16.5 60.92 15.91 61.46 15H65.71C64.85 17.89 62.17 20 59 20C55.13 20 52 16.87 52 13C52 9.13 55.13 6 59 6C62.17 6 64.85 8.11 65.71 11ZM82 13C82 13.51 81.94 14.02 81.84 14.5H72.29C72.77 15.68 73.8 16.5 75 16.5H81.06C79.85 18.59 77.59 20 75 20C71.13 20 68 16.87 68 13C68 9.13 71.13 6 75 6C78.35 6 81.15 8.35 81.84 11.5C81.94 11.98 82 12.49 82 13ZM77.71 11.5C77.23 10.32 76.2 9.5 75 9.5C73.8 9.5 72.77 10.32 72.29 11.5H77.71Z";

// The same word as dots, one character per 2px square of the grid. Placed by hand, not sampled from the shapes.
export const LOGO_GRID = 2;
export const LOGO_DOTS = [
  "##.####.......##.........................",
  "##.#####......##.........................",
  "##.#####.................................",
  "##.#####.####.##..######...#####...#####.",
  "##.#####.##...##..##...##.##...##.##...##",
  "##.####..##...##..##...##.##......##...##",
  "##.......##...##..##...##.##......#######",
  "##.......##...##..##...##.##......##.....",
  "##.......##...##..##...##.##...##.##...##",
  "##.......##...##..##...##..#####...#####.",
];
