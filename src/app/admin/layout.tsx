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
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <SidebarAdmin />
      <main id="conteudo" className="min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
