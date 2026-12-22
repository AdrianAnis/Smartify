import { NAV_GROUPS, findActiveNavItem } from "@/lib/dashboard/nav-items";
import { SISWA_NAV_GROUPS } from "@/lib/siswa/nav-items";

export interface Crumb {
  label: string;
  href: string;
}

const QUIZ_SUBPAGES: Record<string, string> = {
  "waiting-room": "Ruang tunggu",
  monitor: "Pantau kelas",
  result: "Hasil kuis",
};

const FEATURE_STEP_LABELS: Record<string, string> = {
  "kisi-kisi": "Buat kisi-kisi",
  remedial: "Buat remedial",
  "pemeriksaan-kertas": "Periksa lembar",
};

const PAYMENT_SUBPAGES: Record<string, string> = {
  checkout: "Pembayaran",
};

export function buildBreadcrumbs(pathname: string | null): Crumb[] {
  if (!pathname) return [];
  const root = findActiveNavItem(NAV_GROUPS, pathname);
  if (!root) return [];

  const crumbs: Crumb[] = [{ label: root.name, href: root.href }];
  const [section, id, subpage] = pathname.split("/").filter(Boolean);

  if (section === "quiz" && id) {
    const detailHref = `/quiz/${id}`;
    crumbs.push({ label: "Detail kuis", href: detailHref });
    if (subpage && QUIZ_SUBPAGES[subpage]) {
      crumbs.push({ label: QUIZ_SUBPAGES[subpage], href: `${detailHref}/${subpage}` });
    }
  }

  if (section === "dashboard" && id && subpage && FEATURE_STEP_LABELS[id]) {
    crumbs.push({ label: FEATURE_STEP_LABELS[id], href: pathname });
  }

  if (section === "dashboard" && id === "kelas" && subpage) {
    crumbs.push({ label: "Detail kelas", href: `/dashboard/kelas/${subpage}` });
  }

  if (section === "payment" && id && PAYMENT_SUBPAGES[id]) {
    crumbs.push({ label: PAYMENT_SUBPAGES[id], href: `/payment/${id}` });
  }

  return crumbs;
}

export function buildSiswaBreadcrumbs(pathname: string | null): Crumb[] {
  if (!pathname) return [];
  const root = findActiveNavItem(SISWA_NAV_GROUPS, pathname);
  if (!root) return [];

  const crumbs: Crumb[] = [{ label: root.name, href: root.href }];
  const [, section, id] = pathname.split("/").filter(Boolean);
  if (section === "kelas" && id) crumbs.push({ label: "Detail kelas", href: pathname });
  if (section === "gabung" && id) crumbs.push({ label: "Gabung kelas", href: pathname });
  if (section === "materi" && id) crumbs.push({ label: "Materi", href: pathname });
  return crumbs;
}
