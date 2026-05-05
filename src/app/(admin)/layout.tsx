import { getServerSession } from "next-auth";
import { AdminShell } from "@/components/admin-shell";
import { authOptions } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return <AdminShell session={session}>{children}</AdminShell>;
}
