// A clamped cubic ease-out keeps a late or early frame within the two samples.
export function interpolate(from, to, elapsed, duration = 550) {
  if (elapsed <= 0) return from
  if (elapsed >= duration) return to
  return to + (from - to) * (1 - elapsed / duration) ** 3
}
