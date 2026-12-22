import "server-only";
import { randomInt } from "crypto";
import { KODE_GABUNG_ALPHABET, KODE_GABUNG_LENGTH } from "./rules";

export const KODE_GABUNG_ATTEMPTS = 5;

export function generateKodeGabung() {
  let kode = "";
  for (let i = 0; i < KODE_GABUNG_LENGTH; i += 1) {
    kode += KODE_GABUNG_ALPHABET[randomInt(KODE_GABUNG_ALPHABET.length)];
  }
  return kode;
}
