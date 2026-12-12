export const fmt = (t) => {
  try { return new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) } catch { return '' }
}
export const pct = (arr, p) => {
  if (!arr.length) return null
  const s = [...arr].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]
}
// System Usability Scale: odd items score-1, even items 5-score, sum x 2.5
export const susScore = (answers) =>
  answers.reduce((sum, v, i) => sum + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5
