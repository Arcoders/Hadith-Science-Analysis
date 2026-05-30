import { NARRATORS_DB_TAQRIB } from '../../src/data/narrators/taqrib/index.ts'

const db = NARRATORS_DB_TAQRIB
console.log('Total emitted:', db.length)

// Distribución de longitud de nombre
const buckets: Record<string, number> = {
  '0-10': 0, '11-20': 0, '21-30': 0, '31-50': 0, '51-80': 0, '81+': 0,
}
for (const n of db) {
  const len = n.name.length
  if (len <= 10) buckets['0-10']!++
  else if (len <= 20) buckets['11-20']!++
  else if (len <= 30) buckets['21-30']!++
  else if (len <= 50) buckets['31-50']!++
  else if (len <= 80) buckets['51-80']!++
  else buckets['81+']!++
}
console.log('\nName length distribution:', buckets)

// Nombres "sospechosos" (sin "بن" y sin "أبو")
const noFamilyMarker = db.filter(
  (n) => !n.name.includes('بن') && !n.name.includes('أبو') && !n.name.includes('أم '),
)
console.log(`\nNames WITHOUT بن / أبو / أم: ${noFamilyMarker.length} (${((noFamilyMarker.length / db.length) * 100).toFixed(1)}%)`)
console.log('Sample (first 8):')
noFamilyMarker.slice(0, 8).forEach((n, i) => console.log(`  ${i + 1}. [${n.layer}] ${n.name.slice(0, 100)}`))

// Nombres muy cortos (< 8 chars)
const tooShort = db.filter((n) => n.name.length < 8)
console.log(`\nNames shorter than 8 chars: ${tooShort.length}`)
tooShort.slice(0, 5).forEach((n) => console.log(`  - ${n.name}`))

// Nombres muy largos (> 80 chars - probable phrase, not name)
const tooLong = db.filter((n) => n.name.length > 80)
console.log(`\nNames longer than 80 chars: ${tooLong.length}`)
tooLong.slice(0, 5).forEach((n) => console.log(`  - ${n.name.slice(0, 120)}...`))

// Nombres con dígitos (probable OCR artifact)
const withDigits = db.filter((n) => /\d/.test(n.name))
console.log(`\nNames with digits: ${withDigits.length}`)
withDigits.slice(0, 5).forEach((n) => console.log(`  - ${n.name}`))
