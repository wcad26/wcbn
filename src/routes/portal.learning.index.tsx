import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clock, GraduationCap, Layers, PlayCircle, Trophy } from "lucide-react";
import { MemberPage } from "@/components/wcbn/admin-page";
import { StatTile } from "@/components/wcbn/stat-tile";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useIdentity } from "@/lib/wcbn";
import {
  COURSE_FIELDS, LESSON_FIELDS, PROGRESS_FIELDS, courseProgress, formatMinutes,
  type Course, type CourseProgress, type Lesson, type LessonProgress,
} from "@/lib/learning";

export const Route = createFileRoute("/portal/learning/")({
  head: () => ({ meta: [{ title: "Learning — WCBN Member Portal" }, { name: "description", content: "Courses, lessons and quizzes made available to you by WCBN leadership." }] }),
  component: PortalLearning,
});

type Row = { course: Course; lessons: Lesson[]; progress: CourseProgress; minutes: number; lastActivity: string | null };
const TABS = [["all", "All courses"], ["active", "In progress"], ["done", "Completed"]] as const;

function PortalLearning() {
  const { data: identity } = useIdentity();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("all");

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["portal", "learning", identity?.userId],
    enabled: !!identity?.userId,
    queryFn: async (): Promise<Row[]> => {
      const [coursesRes, lessonsRes, progressRes] = await Promise.all([
        supabase.from("wcbn_courses").select(COURSE_FIELDS).eq("status", "published").order("created_at", { ascending: false }),
        supabase.from("wcbn_course_lessons").select(LESSON_FIELDS).order("position"),
        supabase.from("wcbn_lesson_progress").select(PROGRESS_FIELDS).eq("member_id", identity!.wcbnMember?.id ?? ""),
      ]);
      if (coursesRes.error) throw coursesRes.error;
      const lessons = (lessonsRes.data ?? []) as Lesson[];
      const progress = (progressRes.data ?? []) as LessonProgress[];
      return ((coursesRes.data ?? []) as Course[]).map((course) => {
        const own = lessons.filter((l) => l.course_id === course.id);
        const mine = progress.filter((p) => p.course_id === course.id);
        const last = mine.map((p) => p.updated_at).sort().at(-1) ?? null;
        return {
          course, lessons: own,
          progress: courseProgress(own, mine.filter((p) => p.completed_at).map((p) => p.lesson_id)),
          minutes: own.reduce((sum, l) => sum + (l.duration_minutes ?? 0), 0),
          lastActivity: last,
        };
      });
    },
  });

  const inProgress = rows.filter((r) => r.progress.done > 0 && !r.progress.complete);
  const completed = rows.filter((r) => r.progress.complete);
  const lessonsDone = rows.reduce((sum, r) => sum + r.progress.done, 0);
  const resume = [...inProgress].sort((a, b) => (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""))[0];
  const shown = tab === "active" ? inProgress : tab === "done" ? completed : rows;

  return (
    <MemberPage title="Learning" description="Courses made available to you. Pick up where you left off.">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Courses" value={rows.length} detail="Available to you" icon={BookOpen} />
          <StatTile label="In progress" value={inProgress.length} detail="Started, not finished" icon={PlayCircle} tone="blue" />
          <StatTile label="Completed" value={completed.length} detail="Courses finished" icon={Trophy} tone="emerald" />
          <StatTile label="Lessons done" value={lessonsDone} detail="Across all courses" icon={CheckCircle2} tone="amber" />
        </div>

        {resume ? (
          <Link
            to="/portal/learning/$courseId"
            params={{ courseId: resume.course.id }}
            className="group block overflow-hidden rounded-2xl gradient-brand p-5 text-primary-foreground shadow-card sm:p-6"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">Continue learning</p>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-extrabold sm:text-2xl">{resume.course.title}</h2>
                <p className="mt-1 text-xs opacity-90 sm:text-sm">{resume.progress.done} of {resume.progress.total} lessons · {resume.progress.percent}% complete</p>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-foreground/20 transition group-hover:translate-x-1">
                <ArrowRight className="size-5" />
              </span>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-primary-foreground/25">
              <div className="h-full rounded-full bg-primary-foreground" style={{ width: `${resume.progress.percent}%` }} />
            </div>
          </Link>
        ) : null}

        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter courses">
          {TABS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${tab === value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="size-6" /></span>
            <p className="mt-3 text-sm font-semibold text-foreground">
              {tab === "all" ? "No courses are available to you yet" : tab === "active" ? "You have no course in progress" : "You have not completed a course yet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {tab === "all" ? "Courses appear here as soon as leadership makes them available to you." : "Open a course from “All courses” to get going."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((row) => <CourseCard key={row.course.id} row={row} />)}
          </div>
        )}
      </div>
    </MemberPage>
  );
}

function CourseCard({ row }: { row: Row }) {
  const { course, progress, lessons, minutes } = row;
  const duration = formatMinutes(minutes);
  return (
    <Link
      to="/portal/learning/$courseId"
      params={{ courseId: course.id }}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs transition hover:-translate-y-0.5 hover:shadow-card"
    >
      <div className="relative aspect-video overflow-hidden gradient-brand">
        {course.cover_image_url ? (
          <img src={course.cover_image_url} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-primary-foreground/80"><GraduationCap className="size-12" /></span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-card/90 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">{course.level}</span>
        {progress.complete ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-[11px] font-semibold text-success-foreground">
            <CheckCircle2 className="size-3" /> Completed
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-base font-bold text-foreground">{course.title}</h3>
        {course.summary ? <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{course.summary}</p> : null}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Layers className="size-3.5" /> {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}</span>
          {duration ? <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {duration}</span> : null}
        </div>
        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
            <span className="text-muted-foreground">{progress.done} of {progress.total} done</span>
            <span className="text-primary">{progress.percent}%</span>
          </div>
          <Progress value={progress.percent} className="h-1.5" />
          <span className={`mt-4 flex h-9 w-full items-center justify-center rounded-md text-sm font-semibold transition ${progress.complete ? "border border-border text-foreground group-hover:bg-muted" : "bg-primary text-primary-foreground group-hover:bg-primary/90"}`}>
            {progress.complete ? "Review course" : progress.done > 0 ? "Continue" : "Start course"}
          </span>
        </div>
      </div>
    </Link>
  );
}
