import type { ComponentType } from "react";
import type { Outfit } from "../outfits";
import { Bauble, Wreath } from "./decorations";
import { Rudolph, Santa, Snowman } from "./faces";
import type { Paint } from "./paint";
import { MincePie, Pudding } from "./treats";

export { PaintDefs, paintUrl } from "./paint";

/** Each costume, by the name lib/festive.ts uses. */
export const COSTUMES: Record<Outfit, ComponentType<{ paint: Paint }>> = {
  santa: Santa,
  rudolph: Rudolph,
  snowman: Snowman,
  bauble: Bauble,
  pudding: Pudding,
  mincepie: MincePie,
  wreath: Wreath,
};
