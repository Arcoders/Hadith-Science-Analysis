/**
 * Funciones geométricas y de طبقات. Port literal de engine.js:22-42.
 */
import type { GeoPoint, NarratorRecord } from '../types'

export function haversine(
  a: GeoPoint | null | undefined,
  b: GeoPoint | null | undefined,
): number | null {
  if (!a || !b) return null
  const R = 6371
  const toRad = (d: number): number => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(x)))
}

export function yearOverlap(student: NarratorRecord, teacher: NarratorRecord): number {
  const sStart = (student.birth ?? 0) + 15
  const sEnd = student.death ?? Infinity
  const tStart = teacher.birth ?? 0
  const tEnd = teacher.death ?? Infinity
  return Math.max(0, Math.min(sEnd, tEnd) - Math.max(sStart, tStart))
}

export function layerGap(student: NarratorRecord, teacher: NarratorRecord): number {
  if (!student.layer || !teacher.layer) return 0
  return student.layer - teacher.layer
}
