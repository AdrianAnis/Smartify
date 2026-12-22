import {
  IconBilling,
  IconBlueprint,
  IconClasses,
  IconCreateQuiz,
  IconHome,
  IconPaperCheck,
  IconQuizzes,
  IconRemedial,
  IconSettings,
  IconTutorial,
  type IconComponent,
} from "@/components/icons/SmartifyIcons";
import { PAPER_CHECK_ENABLED } from "@/lib/paper/feature";

export interface NavItem {
  name: string;
  href: string;
  icon: IconComponent;
  exact: boolean;
  sections?: string[];
  onMobileBar?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Kuis",
    items: [
      { name: "Beranda", href: "/dashboard", icon: IconHome, exact: true, onMobileBar: true },
      { name: "Kelas", href: "/dashboard/kelas", icon: IconClasses, exact: false, onMobileBar: true },
      { name: "Kuis saya", href: "/dashboard/kuis", icon: IconQuizzes, exact: false, sections: ["/quiz"], onMobileBar: true },
      { name: "Buat kuis", href: "/generate", icon: IconCreateQuiz, exact: false, onMobileBar: true },
    ],
  },
  {
    label: "Fitur Pro",
    items: [
      { name: "Kisi-kisi", href: "/dashboard/kisi-kisi", icon: IconBlueprint, exact: false },
      { name: "Remedial", href: "/dashboard/remedial", icon: IconRemedial, exact: false },
      ...(PAPER_CHECK_ENABLED
        ? [{ name: "Pemeriksaan kertas", href: "/dashboard/pemeriksaan-kertas", icon: IconPaperCheck, exact: false }]
        : []),
    ],
  },
  {
    label: "Bantuan",
    items: [{ name: "Tutorial", href: "/dashboard/tutorial", icon: IconTutorial, exact: false }],
  },
  {
    label: "Akun",
    items: [
      { name: "Paket dan tagihan", href: "/dashboard/billing", icon: IconBilling, exact: false, sections: ["/payment"] },
      { name: "Pengaturan", href: "/dashboard/pengaturan", icon: IconSettings, exact: false },
    ],
  },
];

export function mobileBarItems(groups: NavGroup[]) {
  return groups.flatMap((group) => group.items).filter((item) => item.onMobileBar);
}

export function mobileMoreGroups(groups: NavGroup[]) {
  return groups
    .map((group) => ({ label: group.label, items: group.items.filter((item) => !item.onMobileBar) }))
    .filter((group) => group.items.length > 0);
}

function isWithin(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(base + "/");
}

export function isNavItemActive(item: NavItem, pathname: string | null) {
  if (!pathname) return false;
  const ownMatch = item.exact ? pathname === item.href : isWithin(pathname, item.href);
  return ownMatch || (item.sections ?? []).some((section) => isWithin(pathname, section));
}

export function findActiveNavItem(groups: NavGroup[], pathname: string | null) {
  return groups.flatMap((group) => group.items).find((item) => isNavItemActive(item, pathname)) ?? null;
}
