/**
 * Heurísticas de احتمالية اللقاء, إرسال خفي y اختلاط.
 * Port literal de engine.js:60-140. Constantes calibradas a ojo en F0; F5
 * las re-calibra contra el golden dataset. NO modificar números aquí.
 */
import type { NarratorRecord, MeetingResult, HiddenCutResult, IkhtilatResult } from '../types'
import { normName } from '../matching/normalize'
import { yearOverlap, layerGap } from './geometry'

const NEAR: Readonly<Record<string, readonly string[]>> = {
  المدينة: ['مكة', 'الشام', 'الجزيرة'],
  مكة: ['المدينة', 'اليمن'],
  الكوفة: ['البصرة', 'بغداد'],
  البصرة: ['الكوفة', 'بغداد'],
  دمشق: ['الشام', 'الجزيرة'],
  بغداد: ['الكوفة', 'البصرة', 'الري'],
}

export function checkNearCities(
  c1: string | null | undefined,
  c2: string | null | undefined,
): boolean {
  if (!c1 || !c2) return false
  return (NEAR[c1]?.includes(c2) ?? false) || (NEAR[c2]?.includes(c1) ?? false)
}

export function meetingProbability(
  student: NarratorRecord,
  teacher: NarratorRecord,
): MeetingResult {
  const overlap = yearOverlap(student, teacher)
  if (overlap <= 0) return { prob: 0.0, note: 'انعدم التعاصر' }

  let prob = 0.4

  if (overlap >= 20) prob += 0.2
  else if (overlap >= 10) prob += 0.12
  else if (overlap >= 5) prob += 0.06

  const samCity = !!student.city && !!teacher.city && student.city === teacher.city
  const nearCities = checkNearCities(student.city, teacher.city)
  if (samCity) prob += 0.2
  else if (nearCities) prob += 0.08

  // Conocido como talmidh
  const studentFirstWord = normName(student.name).split(' ')[0] ?? ''
  const knownStudent =
    studentFirstWord.length > 0 &&
    (teacher.students || []).some((s) => normName(s).includes(studentFirstWord))
  if (knownStudent) prob += 0.25

  // Conocido como shaykh
  const teacherFirstWord = normName(teacher.name).split(' ')[0] ?? ''
  const knownTeacher =
    teacherFirstWord.length > 0 &&
    (student.teachers || []).some((t) => normName(t).includes(teacherFirstWord))
  if (knownTeacher) prob += 0.2

  const gap = layerGap(student, teacher)
  if (gap < 0) prob -= 0.2
  if (gap > 2) prob -= 0.15

  prob = Math.max(0.0, Math.min(1.0, prob))

  let note: string
  if (prob >= 0.8) note = 'لقاء موثوق'
  else if (prob >= 0.55) note = 'لقاء محتمل'
  else if (prob >= 0.3) note = 'لقاء ممكن بتحفظ'
  else note = 'لقاء بعيد الاحتمال'

  return { prob, note, overlap }
}

export function hiddenCutCheck(student: NarratorRecord, teacher: NarratorRecord): HiddenCutResult {
  if (!student.layer || !teacher.layer) return { hidden: false, gap: 0 }
  const gap = student.layer - teacher.layer
  if (gap < 0) return { hidden: true, gap, note: 'الطالب أقدم من الشيخ — إشكال طبقي' }
  if (gap > 2) return { hidden: true, gap, note: `فجوة ${gap} طبقات — احتمال إرسال خفي` }
  return { hidden: false, gap }
}

export function ikhtilatCheck(student: NarratorRecord, teacher: NarratorRecord): IkhtilatResult {
  if (!teacher.ikhtilat) return { issue: false }
  const sStart = (student.birth ?? 0) + 15
  const tEnd = teacher.death ?? Infinity
  const start = Math.max(sStart, teacher.birth ?? 0)
  const end = Math.min(student.death ?? Infinity, tEnd)
  const mid = start + Math.max(0, end - start) / 2
  const afterIkhtilat = mid >= teacher.ikhtilat
  return {
    issue: afterIkhtilat,
    note: afterIkhtilat ? `سماع محتمل بعد سنة الاختلاط (${teacher.ikhtilat})` : 'قبل الاختلاط',
  }
}
