import { signIn, submitLogin } from "./support/actions";
import { createStudent, createTeacher } from "./support/db";
import { expect, test } from "./support/test";

const LOGIN_ATTEMPTS = 5;

test("password yang salah ditolak", async ({ page }) => {
  const teacher = await createTeacher("Rina Wati");
  await page.goto("/auth/login");
  await submitLogin(page, teacher.email, "password-yang-salah");
  await expect(page.getByText("Email atau password salah")).toBeVisible();
});

test("login yang berhasil tidak mengurangi jatah percobaan", async ({ context }) => {
  const teacher = await createTeacher("Rina Wati");
  for (let count = 0; count <= LOGIN_ATTEMPTS; count += 1) await signIn(context, teacher);
});

test("dua perangkat bisa masuk ke akun yang sama bersamaan", async ({ context, openPhone }) => {
  const teacher = await createTeacher("Rina Wati");
  const phone = await openPhone();
  const sessions = [context, phone.context()];
  await Promise.all(sessions.map((session) => signIn(session, teacher)));
  for (const session of sessions) expect((await session.request.get("/api/kelas")).status()).toBe(200);
});

test("password salah berulang kali mengunci akun sementara", async ({ context }) => {
  const teacher = await createTeacher("Rina Wati");
  const wrongPassword = { ...teacher, password: "password-yang-salah" };
  for (let count = 0; count < LOGIN_ATTEMPTS; count += 1) await signIn(context, wrongPassword, 400);
  await signIn(context, teacher, 429);
});

test("guru kembali ke halaman yang dituju setelah masuk", async ({ page }) => {
  const teacher = await createTeacher("Rina Wati");
  await page.goto("/dashboard/kelas");
  await expect(page).toHaveURL("/auth/login?redirect=%2Fdashboard%2Fkelas");
  await submitLogin(page, teacher.email, teacher.password);
  await expect(page).toHaveURL("/dashboard/kelas");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kelas");
});

test("siswa masuk ke beranda siswa", async ({ page }) => {
  const student = await createStudent("Andi Pratama");
  await page.goto("/auth/login");
  await submitLogin(page, student.email, student.password);
  await expect(page).toHaveURL("/siswa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Halo, Andi");
});

test("guru dan siswa tidak bisa membuka halaman satu sama lain", async ({ context, page, openPhone }) => {
  await signIn(context, await createTeacher("Rina Wati"));
  await page.goto("/siswa/nilai");
  await expect(page).toHaveURL("/dashboard");

  const phone = await openPhone();
  await signIn(phone.context(), await createStudent("Andi Pratama"));
  await phone.goto("/dashboard/kuis");
  await expect(phone).toHaveURL("/siswa");
});
