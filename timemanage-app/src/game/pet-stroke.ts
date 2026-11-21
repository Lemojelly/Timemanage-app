export type PetStroke = { x: number; began: number; last: number; direction: number; reversed: boolean };

export function beginStroke(x: number, now: number): PetStroke {
  return { x, began: now, last: now, direction: 0, reversed: false };
}

export function moveStroke(stroke: PetStroke, x: number, now: number) {
  if (now - stroke.last > 400) return beginStroke(x, now);
  const distance = x - stroke.x;
  if (Math.abs(distance) < 8) return stroke;
  const direction = Math.sign(distance);
  return {
    ...stroke, x, last: now, direction,
    reversed: stroke.reversed || (stroke.direction !== 0 && direction !== stroke.direction),
  };
}

export function isPetStroke(stroke: PetStroke) {
  return stroke.reversed && stroke.last - stroke.began >= 1500;
}
