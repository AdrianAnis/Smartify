import { randomUUID } from "node:crypto";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { activeToken, type Account } from "./db";

const VIOLATION_INTERVAL_MS = 1_100;

async function post(context: BrowserContext, path: string, data?: Record<string, unknown>, expectedStatus = 200) {
  const response = await context.request.post(path, { data, headers: { "cf-connecting-ip": randomUUID() } });
  expect(response.status(), `POST ${path}`).toBe(expectedStatus);
}

export function signIn(context: BrowserContext, { email, password }: Account, expectedStatus?: number) {
  return post(context, "/api/auth/login", { email, password }, expectedStatus);
}

export async function submitLogin(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}

export async function openWaitingRoom(context: BrowserContext, quizId: string) {
  await post(context, `/api/quiz/${quizId}/publish`);
  return activeToken(quizId);
}

export function startQuiz(context: BrowserContext, quizId: string) {
  return post(context, `/api/quiz/${quizId}/start`);
}

export function endQuiz(context: BrowserContext, quizId: string) {
  return post(context, `/api/quiz/${quizId}/end`);
}

export async function joinQuiz(page: Page, token: string, nama: string) {
  await page.goto(`/join/${token}`);
  await page.getByLabel("Nama", { exact: true }).fill(nama);
  await page.getByRole("button", { name: "Masuk ruang tunggu" }).click();
  await expect(page.getByText(`Berhasil masuk, ${nama}!`)).toBeVisible();
}

export async function answerQuiz(page: Page, answers: string[]) {
  const navigation = page.getByRole("navigation", { name: "Navigasi soal" });

  for (const [index, answer] of answers.entries()) {
    await expect(page.getByText(`Soal ${index + 1} dari ${answers.length}`)).toBeVisible();
    const textAnswer = page.getByLabel("Tulis jawaban");
    if (await textAnswer.isVisible()) await textAnswer.fill(answer);
    else await page.getByRole("button", { name: answer }).click();
    if (index < answers.length - 1) await navigation.getByRole("button", { name: "Selanjutnya" }).click();
  }

  await navigation.getByRole("button", { name: "Kumpulkan" }).click();
  await page.getByRole("button", { name: "Ya, kumpulkan" }).click();
}

export async function leaveQuizPage(page: Page) {
  await page.waitForTimeout(VIOLATION_INTERVAL_MS);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
}
