export type LetterGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'Fail';

export function calculateGrade(marksObtained: number, totalMarks = 100): LetterGrade {
  if (totalMarks <= 0) return 'Fail';
  const percentage = (marksObtained / totalMarks) * 100;
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 40) return 'D';
  return 'Fail';
}

export function getGradeRemark(percentage: number): string {
  if (percentage >= 90) return 'Mumtaz';
  if (percentage >= 80) return 'Jayyid Jiddan';
  if (percentage >= 70) return 'Jayyid';
  if (percentage >= 60) return 'Maqbool';
  if (percentage >= 40) return 'Pass';
  return 'Mehnat Zaroori';
}

export interface ExamScoreItem {
  student_id: string;
  marks_obtained: number;
  total_marks: number;
}

export interface ExamStats {
  totalStudents: number;
  classAveragePct: number;
  highestMarks: number;
  passCount: number;
  passPercentage: number;
}

export function calculateExamStats(entries: ExamScoreItem[]): ExamStats {
  if (entries.length === 0) {
    return {
      totalStudents: 0,
      classAveragePct: 0,
      highestMarks: 0,
      passCount: 0,
      passPercentage: 0,
    };
  }

  let pctSum = 0;
  let highestMarks = 0;
  let passCount = 0;

  for (const item of entries) {
    const total = item.total_marks > 0 ? item.total_marks : 100;
    const pct = (item.marks_obtained / total) * 100;
    pctSum += pct;
    if (item.marks_obtained > highestMarks) highestMarks = item.marks_obtained;
    if (calculateGrade(item.marks_obtained, total) !== 'Fail') {
      passCount += 1;
    }
  }

  return {
    totalStudents: entries.length,
    classAveragePct: Math.round((pctSum / entries.length) * 10) / 10,
    highestMarks,
    passCount,
    passPercentage: Math.round((passCount / entries.length) * 100),
  };
}

export function calculateStudentRank(
  studentTotals: Array<{ student_id: string; obtained: number }>,
  targetStudentId: string,
): { rank: number; ordinal: string } {
  const sorted = [...studentTotals].sort((a, b) => b.obtained - a.obtained);
  const idx = sorted.findIndex((s) => s.student_id === targetStudentId);
  const rank = idx === -1 ? 1 : idx + 1;
  const mod100 = rank % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (rank % 10 === 1) suffix = 'st';
    else if (rank % 10 === 2) suffix = 'nd';
    else if (rank % 10 === 3) suffix = 'rd';
  }
  return { rank, ordinal: `${rank}${suffix}` };
}
