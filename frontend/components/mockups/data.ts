export const KKM = 70;
export const QUIZ_TITLE = "Ekosistem, Kelas 7B";
export const TOTAL_QUESTIONS = 20;
export const TOTAL_STUDENTS = 32;
export const REMEDIAL_COUNT = 8;

interface TopicScore {
  topic: string;
  short: string;
  accuracy: number;
}

export const topicScores: TopicScore[] = [
  { topic: "Komponen ekosistem", short: "Komponen", accuracy: 86 },
  { topic: "Interaksi makhluk hidup", short: "Interaksi", accuracy: 78 },
  { topic: "Rantai makanan", short: "Rantai makanan", accuracy: 42 },
  { topic: "Aliran energi", short: "Energi", accuracy: 71 },
  { topic: "Keseimbangan alam", short: "Keseimbangan", accuracy: 80 },
];

export const hardestTopic = topicScores.reduce((low, item) => (item.accuracy < low.accuracy ? item : low));

interface StudentScore {
  name: string;
  correct: number;
  weak: string;
}

export const studentScores: StudentScore[] = [
  { name: "Aisyah R.", correct: 19, weak: "Aliran energi" },
  { name: "Dimas A.", correct: 18, weak: "Rantai makanan" },
  { name: "Nadia K.", correct: 16, weak: "Rantai makanan" },
  { name: "Citra N.", correct: 13, weak: "Rantai makanan" },
  { name: "Bima P.", correct: 12, weak: "Rantai makanan, Interaksi" },
  { name: "Raka S.", correct: 11, weak: "Rantai makanan, Energi" },
];

export function toScore(correct: number) {
  return Math.round((correct / TOTAL_QUESTIONS) * 100);
}

export function isPassed(correct: number) {
  return toScore(correct) >= KKM;
}

export const remedialStudents = studentScores.filter((student) => !isPassed(student.correct));

export const sampleQuestion = {
  number: 7,
  topic: "Rantai makanan",
  text: "Di sawah, jumlah ular menurun tajam karena diburu. Apa yang paling mungkin terjadi pada tikus dan padi?",
  options: [
    "Tikus berkurang, padi bertambah",
    "Tikus bertambah, padi berkurang",
    "Tikus dan padi sama-sama bertambah",
    "Tikus dan padi tidak berubah",
  ],
  correct: 1,
  explanation:
    "Ular memangsa tikus. Saat ular berkurang, tikus lebih banyak yang bertahan hidup dan memakan lebih banyak padi.",
};
