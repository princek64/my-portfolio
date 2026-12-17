// The numbers behind the photo lightbox. No React and no DOM in here, so tests/lightbox-math.test.mjs
// can check them on their own.

export type Size = { w: number; h: number };
export type Rect = { left: number; top: number; width: number; height: number };
/** The free area of the screen: its size, the room kept for the top bar and caption, and the side gap. */
export type Box = { width: number; height: number; top: number; bottom: number; sideGap: number };

/** How far a drag has to go before it counts (px). Below this a touch is a tap. */
export const DRAG_START = 8;
/** Letting go of an up or down drag past this distance closes the viewer (px). */
export const CLOSE_DISTANCE = 110;
/** ...or faster than this (px per ms), even if it was short. */
export const CLOSE_SPEED = 0.55;
/** Letting go of a sideways drag past this share of the screen width turns the page. */
export const TURN_FRACTION = 0.2;
/** ...or faster than this (px per ms), in the direction of the drag. */
export const TURN_SPEED = 0.45;

/** The biggest rectangle with the photo's shape that fits the free area, centred in it. */
export function fitPhoto(photo: Size, box: Box): Rect {
  const areaW = box.width - box.sideGap * 2;
  const areaH = box.height - box.top - box.bottom;
  const scale = Math.min(areaW / photo.w, areaH / photo.h);
  const width = photo.w * scale;
  const height = photo.h * scale;
  return { left: (box.width - width) / 2, top: box.top + (areaH - height) / 2, width, height };
}

/**
 * How to squeeze the open photo back into its grid tile. The tile shows the middle square of the
 * photo (object-fit: cover), so the pose is a scale plus a crop of the same square, with the tile's
 * rounded corners. Used to grow out of the tile on open and to fly back into it on close.
 */
export function tilePose(tile: Rect, open: Rect, radius: number) {
  const side = Math.min(open.width, open.height);
  const scale = tile.width / side;
  return {
    dx: tile.left + tile.width / 2 - (open.left + open.width / 2),
    dy: tile.top + tile.height / 2 - (open.top + open.height / 2),
    scale,
    insetX: (open.width - side) / 2,
    insetY: (open.height - side) / 2,
    radius: radius / scale,
  };
}

export const shouldClose = (dy: number, speedY: number) =>
  Math.abs(dy) > CLOSE_DISTANCE || Math.abs(speedY) > CLOSE_SPEED;

export const shouldTurn = (dx: number, speedX: number, screenWidth: number) =>
  Math.abs(dx) > screenWidth * TURN_FRACTION ||
  (Math.abs(speedX) > TURN_SPEED && Math.sign(speedX) === Math.sign(dx));

/** At the first and last photo a sideways drag only moves a third as far, so it feels like a wall. */
export const sideDrag = (dx: number, atEdge: boolean) => (atEdge ? dx * 0.3 : dx);

/** What an up or down drag of `dy` px looks like: the backdrop and controls fade, the photo shrinks a little. */
export function dragLook(dy: number) {
  const d = Math.abs(dy);
  return {
    backdrop: Math.max(0, 1 - d / 360),
    chrome: Math.max(0, 1 - d / 90),
    scale: 1 - Math.min(d / 900, 0.2),
  };
}
