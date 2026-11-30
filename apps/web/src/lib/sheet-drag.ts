// Drag math for the mobile bottom sheet (components/map/bottom-sheet.tsx).
// Offsets are in px, positive = finger moved down. `travel` is how far the sheet
// moves between collapsed (only the header showing) and fully open.

/** A drag can't push the sheet past either end: open sheets only go down, collapsed ones only up. */
export function clampSheetDrag(isOpen: boolean, diff: number, travel: number): number {
  const max = Math.max(0, travel);
  const clamped = isOpen ? Math.min(Math.max(diff, 0), max) : Math.max(Math.min(diff, 0), -max);
  return clamped || 0; // normalise -0
}

const FLICK_VELOCITY = 0.5; // px/ms
const MIN_FLICK_DISTANCE = 12;

/** Whether releasing the drag should flip the sheet: far enough (a quarter of the way, capped at 100px) or a quick flick. */
export function shouldToggleSheet(isOpen: boolean, offset: number, velocity: number, travel: number): boolean {
  const threshold = Math.min(100, Math.max(0, travel) * 0.25);
  const distance = isOpen ? offset : -offset;
  const towardToggle = isOpen ? velocity : -velocity;
  if (distance <= 0) return false;
  return distance > threshold || (towardToggle > FLICK_VELOCITY && distance > MIN_FLICK_DISTANCE);
}
