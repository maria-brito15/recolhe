import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SidebarAdmin } from "@/components/admin/SidebarAdmin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen">
      <SidebarAdmin />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
