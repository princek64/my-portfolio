import { iconResponse } from "./icon-art";

export const dynamic = "force-dynamic";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS rounds the corners itself, so the tile is square. The art is drawn at 10px per cell.
  return iconResponse(180, { pad: 10, tile: true });
}
