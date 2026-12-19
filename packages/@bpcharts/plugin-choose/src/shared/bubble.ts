/** Relative radius for a value-sized bubble. Fixed slots and role markers bypass this scale. */
export function bubbleFactor(value: number, max: number, scale: 'area' | 'radius') {
  if (!(value > 0 && max > 0)) return 0
  const ratio = value / max
  return scale === 'area' ? Math.sqrt(ratio) : ratio
}
