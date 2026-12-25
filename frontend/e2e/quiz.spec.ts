import { randomUUID } from "node:crypto";
import { answerQuiz, joinQuiz, leaveQuizPage, openWaitingRoom, signIn, startQuiz } from "./support/actions";
import { CORRECT_ANSWERS, activeToken, createQuiz, createTeacher } from "./support/db";
import { expect, test } from "./support/test";

test("guru menjalankan kuis sampai nilai bisa diunduh", async ({ context, page, openPhone }) => {
  const teacher = await createTeacher("Rina Wati");
  const quizId = await createQuiz(teacher, "Kuis Hukum Newton");
  await signIn(context, teacher);

  await page.goto(`/quiz/${quizId}`);
  await page.getByRole("button", { name: "Publish Kuis" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(`/quiz/${quizId}/waiting-room`);
  await expect(page.getByRole("button", { name: "Mulai Kuis" })).toBeDisabled();

  const token = await activeToken(quizId);
  const [andi, budi] = [await openPhone(), await openPhone()];
  await joinQuiz(andi, token, "Andi");
  await joinQuiz(budi, token, "Budi");
  await expect(page.getByRole("listitem").filter({ hasText: "Andi" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Budi" })).toBeVisible();

  await page.getByRole("button", { name: "Mulai Kuis" }).click();
  await expect(page).toHaveURL(`/quiz/${quizId}/monitor`);
  await answerQuiz(andi, CORRECT_ANSWERS);
  await answerQuiz(budi, ["Newton", "Ketiga", "kecepatan"]);
  await expect(andi.getByRole("heading", { level: 1 })).toHaveText("Selamat Andi, lulus!");
  await expect(budi.getByRole("heading", { level: 1 })).toHaveText("Budi, perlu remedial");
  await expect(page.getByRole("row", { name: /Andi/ })).toContainText("100");

  await page.getByRole("button", { name: "Akhiri kuis" }).click();
  await page.getByRole("button", { name: "Ya, akhiri kuis" }).click();
  await expect(page).toHaveURL(`/quiz/${quizId}/result`);
  await expect(page.getByRole("row", { name: /Andi/ })).toContainText("Lulus");
  await expect(page.getByRole("row", { name: /Budi/ })).toContainText("Remedial");

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Unduh nilai" }).click();
  expect((await download).suggestedFilename()).toMatch(/^Nilai_.+\.xlsx$/);

  await andi.reload();
  await andi.getByRole("link", { name: "Lihat jawaban dan pembahasan" }).click();
  await expect(andi.getByText("Jawaban yang benar adalah Newton.")).toBeVisible();
});

test("meninggalkan halaman tiga kali mengumpulkan jawaban otomatis", async ({ context, openPhone }) => {
  const teacher = await createTeacher("Rina Wati");
  const quizId = await createQuiz(teacher, "Kuis Hukum Newton");
  await signIn(context, teacher);
  const token = await openWaitingRoom(context, quizId);
  const phone = await openPhone();
  await joinQuiz(phone, token, "Citra");
  await startQuiz(context, quizId);
  await expect(phone.getByText("Soal 1 dari 3")).toBeVisible();

  for (const count of [1, 2]) {
    await leaveQuizPage(phone);
    await expect(phone.getByRole("alertdialog", { name: `Peringatan ${count} dari 3` })).toBeVisible();
    await phone.getByRole("button", { name: "Saya mengerti, lanjutkan" }).click();
  }

  await leaveQuizPage(phone);
  await expect(phone).toHaveURL(`/join/${token}/result`);
});

test("tautan kuis yang tidak dikenal ditolak", async ({ page }) => {
  await page.goto(`/join/${randomUUID()}`);
  await expect(page.getByText("Tidak bisa bergabung")).toBeVisible();
});
