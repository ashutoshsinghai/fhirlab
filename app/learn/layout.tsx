import SidebarNav from "@/components/SidebarNav";
import LessonTOC from "@/components/LessonTOC";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_220px] xl:grid-cols-[280px_minmax(0,1fr)_240px]">
      <aside className="hidden lg:block border-r border-[var(--border)] bg-[var(--muted-bg)]/30">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto px-4 py-6">
          <SidebarNav />
        </div>
      </aside>
      <article className="min-w-0 py-10 px-6 lg:px-10">{children}</article>
      <aside className="hidden lg:block">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto px-6 py-10">
          <LessonTOC />
        </div>
      </aside>
    </div>
  );
}
