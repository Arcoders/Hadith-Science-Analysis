/**
 * Jaro-Winkler — literal port of narrators.js:1350-1384. Standard algorithm.
 */
export function jaroWinkler(s1: string, s2: string): number {
  if (s1 === s2) return 1
  const l1 = s1.length
  const l2 = s2.length
  if (!l1 || !l2) return 0

  const matchDist = Math.max(Math.floor(Math.max(l1, l2) / 2) - 1, 0)
  const s1Matches: boolean[] = Array.from({ length: l1 }, () => false)
  const s2Matches: boolean[] = Array.from({ length: l2 }, () => false)
  let matches = 0
  let transpositions = 0

  for (let i = 0; i < l1; i++) {
    const start = Math.max(0, i - matchDist)
    const end = Math.min(i + matchDist + 1, l2)
    for (let j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue
      s1Matches[i] = true
      s2Matches[j] = true
      matches++
      break
    }
  }
  if (!matches) return 0

  let k = 0
  for (let i = 0; i < l1; i++) {
    if (!s1Matches[i]) continue
    while (!s2Matches[k]) k++
    if (s1[i] !== s2[k]) transpositions++
    k++
  }

  const jaro = (matches / l1 + matches / l2 + (matches - transpositions / 2) / matches) / 3
  let prefix = 0
  for (let i = 0; i < Math.min(4, Math.min(l1, l2)); i++) {
    if (s1[i] === s2[i]) prefix++
    else break
  }
  return jaro + prefix * 0.1 * (1 - jaro)
}
