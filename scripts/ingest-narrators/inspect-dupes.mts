import { NARRATORS_DB_TAQRIB } from '../../src/data/narrators/taqrib/index.ts'

const db = NARRATORS_DB_TAQRIB
console.log('Total emitted:', db.length)

const counts = new Map<string, number>()
for (const n of db) counts.set(n.name, (counts.get(n.name) ?? 0) + 1)

const collisions = [...counts.entries()].filter(([, c]) => c > 1)
console.log('Unique names:', counts.size)
console.log('Duplicated names:', collisions.length)
console.log('Total duplicate rows:', collisions.reduce((s, [, c]) => s + (c - 1), 0))

console.log('\nTop 10 by collision count:')
collisions
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10)
  .forEach(([n, c]) => console.log('  x' + c, '|', n.substring(0, 80)))
