// The costumes, in the order a hover moves through them.
export const OUTFITS = ["santa", "rudolph", "snowman", "bauble", "pudding", "mincepie", "wreath"] as const;

export type Outfit = (typeof OUTFITS)[number];

export const OUTFIT_NAMES: Record<Outfit, string> = {
  santa: "Santa",
  rudolph: "Rudolph",
  snowman: "Snowman",
  bauble: "Bauble",
  pudding: "Christmas pudding",
  mincepie: "Mince pie",
  wreath: "Wreath",
};

/** The outfit after this one. */
export function nextOutfit(current: Outfit): Outfit {
  return OUTFITS[(OUTFITS.indexOf(current) + 1) % OUTFITS.length] ?? "santa";
}
