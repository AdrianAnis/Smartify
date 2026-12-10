export type AttentionKind = "kertas_siap" | "kertas_diproses" | "kertas_belum" | "remedial";

export interface AttentionEntry {
  kind: AttentionKind;
  quizId: string;
  judul: string;
  count: number;
}
