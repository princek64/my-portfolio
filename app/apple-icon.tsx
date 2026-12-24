import { homeScreenIcon } from "./icon-art";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS rounds the corners itself, so the tile is square.
  return homeScreenIcon();
}
