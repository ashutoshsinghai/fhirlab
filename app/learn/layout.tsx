import SidebarNav from "@/components/SidebarNav";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-[280px_1fr]">
      <aside className="hidden lg:block border-r border-[var(--border)] bg-[var(--muted-bg)]/30">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto px-5 py-8">
          <SidebarNav />
        </div>
      </aside>
      <article className="min-w-0 py-12 px-6 lg:px-12 xl:px-20">
        <div className="max-w-[760px] mx-auto">{children}</div>
      </article>
    </div>
  );
}
