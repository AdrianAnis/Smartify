import { IconClasses, IconHome, IconProfile, IconResult } from "@/components/icons/SmartifyIcons";
import type { NavGroup } from "@/lib/dashboard/nav-items";

export const SISWA_NAV_GROUPS: NavGroup[] = [
  {
    label: "Belajar",
    items: [
      { name: "Beranda", href: "/siswa", icon: IconHome, exact: true, onMobileBar: true },
      { name: "Kelas", href: "/siswa/kelas", icon: IconClasses, exact: false, sections: ["/siswa/gabung", "/siswa/materi"], onMobileBar: true },
      { name: "Nilai", href: "/siswa/nilai", icon: IconResult, exact: false, onMobileBar: true },
    ],
  },
  {
    label: "Akun",
    items: [{ name: "Profil", href: "/siswa/profil", icon: IconProfile, exact: false, onMobileBar: true }],
  },
];
