import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronLeft, Circle, Clock, Download, ExternalLink,
  GraduationCap, ListChecks, Lock, Maximize2, RotateCcw, Trophy, XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useIdentity } from "@/lib/wcbn";
import {
  COURSE_FIELDS, LESSON_FIELDS, PROGRESS_FIELDS, courseProgress, formatMinutes, isLessonLocked, lessonTypeMeta, resolveContent,
  type Course, type Lesson, type LessonProgress,
} from "@/lib/learning";

export const Route = createFileRoute("/portal/learning/$courseId")({
  head: () => ({ meta: [{ title: "Course — WCBN Member Portal" }, { name: "description", content: "Take your WCBN course: watch, read, and complete the quizzes." }] }),
  component: CoursePlayer,
});

function CoursePlayer() {
  const { courseId } = Route.useParams();
  const { data: identity } = useIdentity();
  const memberId = identity?.wcbnMember?.id;
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const queryKey = ["portal", "learning", "course", courseId, memberId];

  const { data, isLoading } = useQuery({
    queryKey,
    enabled: !!memberId,
    queryFn: async () => {
      const [courseRes, lessonsRes, progressRes] = await Promise.all([
        supabase.from("wcbn_courses").select(COURSE_FIELDS).eq("id", courseId).eq("status", "published").maybeSingle(),
        supabase.from("wcbn_course_lessons").select(LESSON_FIELDS).eq("course_id", courseId).order("position"),
        supabase.from("wcbn_lesson_progress").select(PROGRESS_FIELDS).eq("course_id", courseId).eq("member_id", memberId!),
      ]);
      return {
        course: (courseRes.data ?? null) as Course | null,
        lessons: (lessonsRes.data ?? []) as Lesson[],
        progress: (progressRes.data ?? []) as LessonProgress[],
      };
    },
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({ queryKey: ["portal", "learning", identity?.userId] }),
    ]);
  };

  const complete = useMutation({
    mutationFn: async (lessonId: string) => {
      const { error } = await supabase.rpc("wcbn_complete_lesson", { _lesson_id: lessonId });
      if (error) throw error;
      return lessonId;
    },
    onSuccess: async (lessonId) => {
      await refresh();
      const index = lessons.findIndex((l) => l.id === lessonId);
      const next = lessons[index + 1];
      if (next) setActiveId(next.id);
      toast.success(next ? "Lesson completed" : "Lesson completed — that was the last one");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const course = data?.course ?? null;
  const lessons = data?.lessons ?? [];
  const progressRows = data?.progress ?? [];

  if (isLoading || !memberId) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-2/3 rounded-xl" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="aspect-video rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-dashed border-border bg-card p-10 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="size-6" /></span>
        <p className="mt-3 text-sm font-semibold text-foreground">This course is not available to you</p>
        <p className="mt-1 text-xs text-muted-foreground">It may have been removed or not yet opened to you.</p>
        <Button asChild size="sm" className="mt-5"><Link to="/portal/learning">Back to my courses</Link></Button>
      </div>
    );
  }

  const doneIds = progressRows.filter((p) => p.completed_at).map((p) => p.lesson_id);
  const overall = courseProgress(lessons, doneIds);
  const active = lessons.find((l) => l.id === activeId) ?? lessons.find((l) => l.id === overall.nextLessonId) ?? lessons[0] ?? null;
  const activeIndex = active ? lessons.findIndex((l) => l.id === active.id) : -1;
  const previous = activeIndex > 0 ? lessons[activeIndex - 1] : undefined;
  const next = activeIndex >= 0 ? lessons[activeIndex + 1] : undefined;
  const locked = (id: string) => isLessonLocked(lessons, doneIds, id, course.sequential);
  const activeProgress = active ? progressRows.find((p) => p.lesson_id === active.id) : undefined;
  const activeDone = !!activeProgress?.completed_at;

  return (
    <div className="space-y-5 animate-in fade-in-50 duration-150">
      <header className="space-y-3">
        <Link to="/portal/learning" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" /> My courses
        </Link>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{course.title}</h1>
            <p className="mt-0.5 text-xs text-muted-foreground">{overall.done} of {overall.total} lessons completed</p>
          </div>
          <span className="shrink-0 text-2xl font-extrabold text-primary">{overall.percent}%</span>
        </div>
        <Progress value={overall.percent} className="h-2" aria-label="Course progress" />
      </header>

      {overall.complete ? (
        <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-success-foreground"><Trophy className="size-5" /></span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Course completed</p>
            <p className="text-xs text-muted-foreground">Well done. You can revisit any lesson at any time.</p>
          </div>
        </div>
      ) : null}

      {!active ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">Lessons for this course are being prepared.</div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0 space-y-4">
            {locked(active.id) ? (
              <div className="grid aspect-video place-items-center rounded-2xl bg-ink p-6 text-center text-ink-foreground">
                <div>
                  <Lock className="mx-auto size-8 opacity-80" />
                  <p className="mt-3 text-sm font-semibold">Complete the earlier lessons to open this one</p>
                </div>
              </div>
            ) : active.lesson_type === "quiz" ? (
              <QuizPanel key={active.id} lesson={active} progress={activeProgress} onGraded={refresh} />
            ) : (
              <LessonStage key={active.id} lesson={active} />
            )}

            <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">Lesson {activeIndex + 1} of {lessons.length}</span>
                <span>{lessonTypeMeta(active.lesson_type).label}</span>
                {formatMinutes(active.duration_minutes) ? <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {formatMinutes(active.duration_minutes)}</span> : null}
                {activeDone ? <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="size-3.5" /> Completed</span> : null}
              </div>
              <h2 className="mt-2 text-lg font-bold text-foreground">{active.title}</h2>
              {active.summary ? <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted-foreground">{active.summary}</p> : null}

              <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap sm:items-center">
                {active.lesson_type !== "quiz" && !locked(active.id) ? (
                  <Button onClick={() => complete.mutate(active.id)} disabled={activeDone || complete.isPending} className="sm:min-w-44">
                    <Check className="size-4" />
                    {activeDone ? "Completed" : complete.isPending ? "Saving…" : next ? "Mark complete & continue" : "Mark complete"}
                  </Button>
                ) : null}
                <LessonLinks lesson={active} hidden={locked(active.id)} />
                <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
                  <Button variant="outline" disabled={!previous} onClick={() => previous && setActiveId(previous.id)}>
                    <ArrowLeft className="size-4" /> Previous
                  </Button>
                  <Button variant="outline" disabled={!next || locked(next.id)} onClick={() => next && setActiveId(next.id)}>
                    Next <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>

            {course.description ? (
              <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                <h3 className="text-sm font-bold text-foreground">About this course</h3>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted-foreground">{course.description}</p>
              </div>
            ) : null}
          </section>

          <aside className="rounded-2xl border border-border/70 bg-card lg:sticky lg:top-20" aria-label="Course lessons">
            <div className="flex items-center gap-2 border-b border-border/70 px-4 py-3">
              <ListChecks className="size-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Course content</h3>
              {course.sequential ? <span className="ml-auto text-[11px] font-medium text-muted-foreground">Taken in order</span> : null}
            </div>
            <ol className="max-h-[65svh] space-y-1 overflow-y-auto p-2">
              {lessons.map((lesson, index) => {
                const done = doneIds.includes(lesson.id);
                const isLocked = locked(lesson.id);
                const current = lesson.id === active.id;
                const Icon = lessonTypeMeta(lesson.lesson_type).icon;
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      disabled={isLocked}
                      aria-current={current ? "step" : undefined}
                      onClick={() => setActiveId(lesson.id)}
                      className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        current ? "bg-primary/10" : "hover:bg-muted/70"
                      } ${isLocked ? "cursor-not-allowed opacity-55" : ""}`}
                    >
                      <span className={`mt-0.5 grid size-6 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-success text-success-foreground" : current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        {done ? <Check className="size-3.5" /> : isLocked ? <Lock className="size-3" /> : index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${current ? "text-primary" : "text-foreground"}`}>{lesson.title}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Icon className="size-3.5" /> {lessonTypeMeta(lesson.lesson_type).label}
                          {formatMinutes(lesson.duration_minutes) ? <span>· {formatMinutes(lesson.duration_minutes)}</span> : null}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      )}
    </div>
  );
}

/** The player: YouTube, Drive, Slides and documents shown in place, on a dark stage that can go full screen. */
function LessonStage({ lesson }: { lesson: Lesson }) {
  const stage = useRef<HTMLDivElement>(null);
  const source = resolveContent(lesson.content_url);
  const tall = lesson.lesson_type === "document";

  if (!source || source.mode === "link" || !source.embedUrl) {
    return (
      <div className="grid aspect-video place-items-center rounded-2xl bg-ink p-6 text-center text-ink-foreground">
        <div>
          <ExternalLink className="mx-auto size-8 opacity-80" />
          <p className="mt-3 text-sm font-semibold">{lesson.content_url ? "This lesson opens in a new tab" : "The content for this lesson has not been added yet"}</p>
          {lesson.content_url ? (
            <Button asChild variant="secondary" size="sm" className="mt-4">
              <a href={lesson.content_url} target="_blank" rel="noreferrer noopener">Open lesson</a>
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div ref={stage} className="group relative overflow-hidden rounded-2xl bg-ink shadow-card">
      <div className={tall ? "h-[72svh] min-h-96" : "aspect-video"}>
        {source.mode === "video" ? (
          <video src={source.embedUrl} controls playsInline preload="metadata" className="size-full" />
        ) : (
          <iframe
            src={source.embedUrl}
            title={lesson.title}
            className="size-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>
      {source.mode === "frame" && lesson.lesson_type !== "video" ? (
        <button
          type="button"
          onClick={() => void stage.current?.requestFullscreen?.()}
          className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-[11px] font-semibold text-ink-foreground backdrop-blur-sm transition hover:bg-ink"
        >
          <Maximize2 className="size-3.5" /> Full screen
        </button>
      ) : null}
    </div>
  );
}

function LessonLinks({ lesson, hidden }: { lesson: Lesson; hidden: boolean }) {
  if (hidden || lesson.lesson_type === "quiz" || !lesson.content_url) return null;
  const source = resolveContent(lesson.content_url);
  return (
    <>
      {lesson.allow_download && source?.downloadUrl ? (
        <Button asChild variant="outline">
          <a href={source.downloadUrl} target="_blank" rel="noreferrer noopener"><Download className="size-4" /> Download</a>
        </Button>
      ) : null}
    </>
  );
}

type QuizQuestion = { id: string; prompt: string; options: string[] };
type QuizResult = { score: number; passed: boolean; correct: number; total: number; pass_percent: number; results: { id: string; correct: boolean; explanation: string | null }[] };

function QuizPanel({ lesson, progress, onGraded }: { lesson: Lesson; progress: LessonProgress | undefined; onGraded: () => Promise<void> }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  const { data: questions = [], isLoading } = useQuery({
    queryKey: ["portal", "learning", "quiz", lesson.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("wcbn_get_quiz", { _lesson_id: lesson.id });
      if (error) throw error;
      return (data ?? []) as unknown as QuizQuestion[];
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("wcbn_submit_quiz", { _lesson_id: lesson.id, _answers: answers });
      if (error) throw error;
      return data as unknown as QuizResult;
    },
    onSuccess: async (graded) => {
      setResult(graded);
      await onGraded();
      if (graded.passed) toast.success(`Quiz passed with ${graded.score}%`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const feedback = (id: string) => result?.results.find((r) => r.id === id);

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground">Quiz</h2>
          <p className="text-xs text-muted-foreground">Reach {lesson.pass_percent}% to complete this lesson. You can retake it.</p>
        </div>
        {progress?.quiz_score != null ? (
          <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${progress.quiz_passed ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
            Best score {progress.quiz_score}%
          </span>
        ) : null}
      </div>

      {result ? (
        <div className={`mt-4 flex items-center gap-3 rounded-xl border p-4 ${result.passed ? "border-success/30 bg-success/10" : "border-destructive/30 bg-destructive/10"}`} role="status">
          {result.passed ? <CheckCircle2 className="size-6 shrink-0 text-success" /> : <XCircle className="size-6 shrink-0 text-destructive" />}
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">{result.passed ? "You passed" : "Not passed yet"} — {result.score}%</p>
            <p className="text-xs text-muted-foreground">{result.correct} of {result.total} correct. Pass mark {result.pass_percent}%.</p>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <Skeleton className="mt-4 h-48 rounded-xl" />
      ) : questions.length === 0 ? (
        <p className="mt-4 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">The questions for this quiz have not been added yet.</p>
      ) : (
        <ol className="mt-5 space-y-5">
          {questions.map((q, qi) => {
            const fb = feedback(q.id);
            return (
              <li key={q.id}>
                <fieldset disabled={!!result}>
                  <legend className="flex items-start gap-2 text-sm font-semibold text-foreground">
                    <span className="shrink-0 text-primary">{qi + 1}.</span>
                    <span className="min-w-0">{q.prompt}</span>
                    {fb ? (fb.correct ? <CheckCircle2 className="size-4 shrink-0 text-success" /> : <XCircle className="size-4 shrink-0 text-destructive" />) : null}
                  </legend>
                  <div className="mt-2.5 grid gap-2">
                    {q.options.map((option, oi) => {
                      const chosen = answers[q.id] === oi;
                      return (
                        <label
                          key={oi}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${chosen ? "border-primary bg-primary/10 font-semibold text-foreground" : "border-border hover:bg-muted/60"}`}
                        >
                          <input type="radio" name={q.id} className="sr-only" checked={chosen} onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))} />
                          {chosen ? <CheckCircle2 className="size-4 shrink-0 text-primary" /> : <Circle className="size-4 shrink-0 text-muted-foreground" />}
                          <span className="min-w-0">{option}</span>
                        </label>
                      );
                    })}
                  </div>
                  {fb?.explanation ? <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{fb.explanation}</p> : null}
                </fieldset>
              </li>
            );
          })}
        </ol>
      )}

      {questions.length > 0 ? (
        <div className="mt-6 grid gap-2 sm:flex sm:items-center">
          {result ? (
            <Button variant={result.passed ? "outline" : "default"} onClick={() => { setResult(null); setAnswers({}); }}>
              <RotateCcw className="size-4" /> {result.passed ? "Retake quiz" : "Try again"}
            </Button>
          ) : (
            <>
              <Button onClick={() => submit.mutate()} disabled={answered < questions.length || submit.isPending}>
                {submit.isPending ? "Checking…" : "Submit answers"}
              </Button>
              <span className="text-xs text-muted-foreground">{answered} of {questions.length} answered</span>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
