import AppShell from "@/components/AppShell";

export const instant = false;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
