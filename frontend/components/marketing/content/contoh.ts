export interface SampleQuestion {
  topic: string;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface SampleQuiz {
  id: string;
  subject: string;
  title: string;
  source: string;
  questions: SampleQuestion[];
}

export const sampleQuizzes: SampleQuiz[] = [
  {
    id: "ipa",
    subject: "IPA kelas 7",
    title: "Ekosistem",
    source: "Ekosistem_Kelas7.pdf",
    questions: [
      {
        topic: "Komponen ekosistem",
        text: "Manakah yang termasuk komponen abiotik di kolam ikan?",
        options: ["Lumut", "Cahaya matahari", "Ikan nila", "Bakteri pengurai"],
        correct: 1,
        explanation: "Abiotik berarti benda tak hidup. Cahaya matahari tidak hidup, sedangkan lumut, ikan, dan bakteri adalah makhluk hidup.",
      },
      {
        topic: "Rantai makanan",
        text: "Di sawah, jumlah ular menurun tajam karena diburu. Apa yang paling mungkin terjadi pada tikus dan padi?",
        options: [
          "Tikus berkurang, padi bertambah",
          "Tikus bertambah, padi berkurang",
          "Tikus dan padi sama-sama bertambah",
          "Tikus dan padi tidak berubah",
        ],
        correct: 1,
        explanation: "Ular memangsa tikus. Saat ular berkurang, tikus lebih banyak yang bertahan hidup dan memakan lebih banyak padi.",
      },
      {
        topic: "Interaksi makhluk hidup",
        text: "Lebah mengambil nektar bunga dan membantu penyerbukannya. Hubungan ini disebut...",
        options: ["Parasitisme", "Komensalisme", "Mutualisme", "Kompetisi"],
        correct: 2,
        explanation: "Mutualisme adalah hubungan yang menguntungkan keduanya. Lebah mendapat makanan, bunga terbantu berkembang biak.",
      },
    ],
  },
  {
    id: "matematika",
    subject: "Matematika kelas 5",
    title: "Pecahan",
    source: "Pecahan_Kelas5.pdf",
    questions: [
      {
        topic: "Pecahan senilai",
        text: "Pecahan yang senilai dengan 2/3 adalah...",
        options: ["4/5", "4/6", "6/8", "3/2"],
        correct: 1,
        explanation: "Kalikan pembilang dan penyebut dengan angka yang sama. 2 x 2 = 4 dan 3 x 2 = 6, jadi 2/3 senilai dengan 4/6.",
      },
      {
        topic: "Penjumlahan pecahan",
        text: "Ibu memakai 1/4 kg gula untuk kue dan 1/2 kg gula untuk sirup. Berapa gula yang dipakai Ibu?",
        options: ["2/6 kg", "1/8 kg", "3/4 kg", "1 kg"],
        correct: 2,
        explanation: "Samakan penyebutnya dulu. 1/2 sama dengan 2/4, lalu 1/4 + 2/4 = 3/4 kg.",
      },
      {
        topic: "Membandingkan pecahan",
        text: "Dina menghabiskan 3/8 roti, Raka menghabiskan 1/2 roti yang sama besar. Siapa yang makan lebih banyak?",
        options: ["Dina", "Raka", "Sama banyak", "Tidak bisa dibandingkan"],
        correct: 1,
        explanation: "1/2 sama dengan 4/8. Karena 4/8 lebih besar dari 3/8, Raka makan lebih banyak.",
      },
    ],
  },
  {
    id: "bahasa",
    subject: "Bahasa Indonesia kelas 8",
    title: "Teks berita",
    source: "TeksBerita_Kelas8.pdf",
    questions: [
      {
        topic: "Unsur berita",
        text: "\"Banjir merendam tiga desa pada Senin pagi.\" Kata yang menjawab unsur kapan adalah...",
        options: ["Banjir", "Merendam", "Tiga desa", "Senin pagi"],
        correct: 3,
        explanation: "Unsur kapan menjelaskan waktu kejadian. Dalam kalimat itu, waktunya adalah Senin pagi.",
      },
      {
        topic: "Fakta dan opini",
        text: "Manakah kalimat yang berisi opini?",
        options: [
          "Lomba diikuti 12 sekolah.",
          "Acara dimulai pukul 08.00.",
          "Panggungnya sangat indah.",
          "Juara pertama berasal dari kelas 8.",
        ],
        correct: 2,
        explanation: "Opini adalah pendapat. Indah atau tidaknya panggung tergantung penilaian orang, sedangkan kalimat lain bisa dicek kebenarannya.",
      },
      {
        topic: "Struktur berita",
        text: "Bagian berita yang memuat informasi terpenting dan terletak di awal disebut...",
        options: ["Judul", "Teras berita", "Tubuh berita", "Ekor berita"],
        correct: 1,
        explanation: "Teras berita ada di paragraf awal dan merangkum hal terpenting. Rinciannya dijelaskan di tubuh berita.",
      },
    ],
  },
];
