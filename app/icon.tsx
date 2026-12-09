import { iconResponse } from "./icon-art";

export const dynamic = "force-dynamic";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return iconResponse(32, { round: 3 });
}
