import "server-only";
import { createHash } from "crypto";
import { profilKeySource, type ProfilInput } from "./profil";

export function computeProfilKey(profil: ProfilInput) {
  return createHash("sha256").update(profilKeySource(profil)).digest("hex");
}
