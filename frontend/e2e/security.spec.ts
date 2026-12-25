import { joinQuiz, openWaitingRoom, signIn, startQuiz } from "./support/actions";
import { createQuiz, createStudent, createTeacher } from "./support/db";
import { expect, test } from "./support/test";

test("halaman memasang header keamanan", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("API guru menolak tamu dan siswa", async ({ context, request }) => {
  expect((await request.get("/api/kelas")).status()).toBe(401);
  await signIn(context, await createStudent("Andi Pratama"));
  expect((await context.request.get("/api/kelas")).status()).toBe(403);
});

test("kuis milik guru lain tidak bisa dibuka", async ({ context }) => {
  const quizId = await createQuiz(await createTeacher("Rina Wati"), "Kuis Hukum Newton");
  await signIn(context, await createTeacher("Dimas Saputra"));
  expect((await context.request.get(`/api/quiz/${quizId}`)).status()).toBe(404);
});

test("siswa tidak menerima soal lebih awal atau kunci jawaban", async ({ context, openPhone }) => {
  const teacher = await createTeacher("Rina Wati");
  const quizId = await createQuiz(teacher, "Kuis Hukum Newton");
  await signIn(context, teacher);
  const token = await openWaitingRoom(context, quizId);
  const phone = await openPhone();
  await joinQuiz(phone, token, "Andi");

  const questionsPath = `/api/join/${token}/questions`;
  expect((await phone.request.get(questionsPath)).status()).toBe(403);

  await startQuiz(context, quizId);
  const response = await phone.request.get(questionsPath);
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("Hasil bagi gaya terhadap massa disebut");
  expect(body).not.toMatch(/percepatan|is_benar/);
});
