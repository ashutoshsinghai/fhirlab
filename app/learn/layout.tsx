import SidebarNav from "@/components/SidebarNav";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block border-r border-[var(--border)] bg-[var(--muted-bg)]/30">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto px-4 py-6">
          <SidebarNav />
        </div>
      </aside>
      <article className="min-w-0 py-10 pl-6 pr-6 lg:pl-10 lg:pr-8 max-w-[1000px]">{children}</article>
    </div>
  );
}
