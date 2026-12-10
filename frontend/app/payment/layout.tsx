import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default function PaymentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
