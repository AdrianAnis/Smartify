import { answerQuiz, endQuiz, openWaitingRoom, signIn, startQuiz, submitLogin } from "./support/actions";
import { CORRECT_ANSWERS, createKelas, createQuiz, createStudent, createTeacher } from "./support/db";
import { expect, test } from "./support/test";

test("siswa bergabung lewat kode setelah disetujui guru", async ({ context, page, openPhone }) => {
  await signIn(context, await createTeacher("Rina Wati"));
  await page.goto("/dashboard/kelas");
  await page.getByRole("button", { name: "Buat kelas", exact: true }).click();
  const form = page.getByRole("dialog", { name: "Buat kelas" });
  await form.getByLabel("Nama kelas").fill("XI IPA 2");
  await form.getByRole("button", { name: "Buat kelas" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("XI IPA 2");

  await page.getByRole("button", { name: "Kode dan QR" }).click();
  const kode = await page.getByLabel(/^Kode kelas ./).innerText();

  const phone = await openPhone();
  await signIn(phone.context(), await createStudent("Andi Pratama"));
  await phone.goto(`/siswa/gabung/${kode}`);
  await phone.getByRole("button", { name: "Minta bergabung" }).click();
  await expect(phone).toHaveURL("/siswa/kelas");

  await page.reload();
  await page.getByRole("listitem").filter({ hasText: "Andi Pratama" }).getByRole("button", { name: "Terima" }).click();
  await expect(page.getByRole("region", { name: /Anggota aktif/ })).toContainText("Andi Pratama");

  await phone.reload();
  await phone.getByRole("link", { name: /XI IPA 2/ }).click();
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText("XI IPA 2");
});

test("kuis kelas hanya untuk anggota dan nilainya masuk rekap", async ({ context, page, openPhone }) => {
  const teacher = await createTeacher("Rina Wati");
  const member = await createStudent("Andi Pratama");
  const kelas = await createKelas(teacher, "XI IPA 3", [member]);
  const quizId = await createQuiz(teacher, "Kuis Hukum Newton", kelas.id);
  await signIn(context, teacher);
  const token = await openWaitingRoom(context, quizId);

  const outsider = await openPhone();
  await signIn(outsider.context(), await createStudent("Budi Santoso"));
  await outsider.goto(`/join/${token}`);
  await expect(outsider.getByText("Anda belum terdaftar di kelas ini.")).toBeVisible();

  const phone = await openPhone();
  await phone.goto(`/join/${token}`);
  await phone.getByRole("link", { name: "Masuk dengan akun siswa" }).click();
  await submitLogin(phone, member.email, member.password);
  await phone.getByRole("button", { name: "Masuk ruang tunggu" }).click();
  await expect(phone.getByText("Berhasil masuk, Andi Pratama!")).toBeVisible();

  await startQuiz(context, quizId);
  await answerQuiz(phone, CORRECT_ANSWERS);
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText("Selamat Andi Pratama, lulus!");
  await endQuiz(context, quizId);

  await page.goto(`/dashboard/kelas/${kelas.publicId}`);
  await page.getByRole("tab", { name: "Rekap nilai" }).click();
  await expect(page.getByRole("row", { name: /Andi Pratama/ })).toContainText("100");
});
