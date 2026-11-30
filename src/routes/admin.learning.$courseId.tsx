import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, ChevronLeft, Info, Pencil, Plus, Search, Trash2, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { AdminPage } from "@/components/wcbn/admin-page";
import { CourseFormDialog } from "@/components/wcbn/course-form";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Field, Native } from "@/components/wcbn/form-field";
import { supabase } from "@/integrations/supabase/client";
import { getCategoryTrack } from "@/lib/fees";
import { useIdentity } from "@/lib/wcbn";
import {
  COURSE_FIELDS, COURSE_TRACKS, LESSON_FIELDS, LESSON_TYPES, audienceLabel, formatMinutes, lessonTypeMeta, resolveContent,
  type Course, type Lesson, type LessonType,
} from "@/lib/learning";

export const Route = createFileRoute("/admin/learning/$courseId")({ component: CourseBuilder });

type ProgressRow = { member_id: string; lesson_id: string; completed_at: string | null; quiz_score: number | null; updated_at: string };
type MemberRow = { id: string; name: string; email: string; track: string };

function CourseBuilder() {
  const { courseId } = Route.useParams();
  const { data: identity } = useIdentity();
  const queryClient = useQueryClient();
  const queryKey = ["admin", "learning", "course", courseId];
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const [courseRes, lessonsRes, assignRes, progressRes, membersRes] = await Promise.all([
        supabase.from("wcbn_courses").select(COURSE_FIELDS).eq("id", courseId).maybeSingle(),
        supabase.from("wcbn_course_lessons").select(LESSON_FIELDS).eq("course_id", courseId).order("position"),
        supabase.from("wcbn_course_assignments").select("member_id").eq("course_id", courseId),
        supabase.from("wcbn_lesson_progress").select("member_id, lesson_id, completed_at, quiz_score, updated_at").eq("course_id", courseId),
        supabase.from("wcbn_members").select("id, member_type, profiles(first_name, last_name, email), wcbn_membership_categories(applicant_type, code)").eq("status", "active"),
      ]);
      const members: MemberRow[] = (membersRes.data ?? []).map((m) => {
        const p = m.profiles;
        return {
          id: m.id,
          name: [p?.first_name, p?.last_name].filter(Boolean).join(" ") || p?.email || "Member",
          email: p?.email ?? "",
          track: m.wcbn_membership_categories ? getCategoryTrack(m.wcbn_membership_categories) : m.member_type === "mentor" ? "mentor" : m.member_type === "professional" ? "investor" : "entrepreneur",
        };
      }).sort((a, b) => a.name.localeCompare(b.name));
      return {
        course: (courseRes.data ?? null) as Course | null,
        lessons: (lessonsRes.data ?? []) as Lesson[],
        assigned: (assignRes.data ?? []).map((a) => a.member_id),
        progress: (progressRes.data ?? []) as ProgressRow[],
        members,
      };
    },
  });

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey }),
    queryClient.invalidateQueries({ queryKey: ["admin", "learning"], exact: true }),
  ]);

  const setStatus = useMutation({
    mutationFn: async (status: string) => {
      const { error } = await supabase.from("wcbn_courses").update({ status }).eq("id", courseId);
      if (error) throw error;
      return status;
    },
    onSuccess: (status) => { toast.success(status === "published" ? "Course published" : "Course moved back to draft"); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <AdminPage><div className="space-y-3"><Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div></AdminPage>;
  const course = data?.course;
  if (!data || !course) {
    return (
      <AdminPage>
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-semibold text-foreground">This course no longer exists</p>
          <Button asChild size="sm" className="mt-4"><Link to="/admin/learning">Back to courses</Link></Button>
        </div>
      </AdminPage>
    );
  }
  const published = course.status === "published";

  return (
    <AdminPage>
      <div className="space-y-5">
        <Link to="/admin/learning" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" /> All courses
        </Link>

        <div className="grid gap-4 rounded-2xl border border-border/70 bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-foreground sm:text-xl">{course.title}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{audienceLabel(course.audience)} · {course.level}{course.sequential ? " · Taken in order" : ""}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Switch checked={published} disabled={setStatus.isPending} onCheckedChange={(v) => setStatus.mutate(v ? "published" : "draft")} aria-label="Published" />
              {published ? "Published" : "Draft"}
            </label>
            <Button variant="outline" size="sm" onClick={() => setDetailsOpen(true)}><Pencil className="size-4" /> Edit details</Button>
          </div>
        </div>

        {published && data.lessons.length === 0 ? (
          <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-xs text-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" /> This course is published but has no lessons yet.
          </p>
        ) : null}

        <Tabs defaultValue="lessons">
          <TabsList>
            <TabsTrigger value="lessons">Lessons ({data.lessons.length})</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
            <TabsTrigger value="learners">Learners</TabsTrigger>
          </TabsList>
          <TabsContent value="lessons" className="mt-4"><LessonsTab courseId={courseId} lessons={data.lessons} onChanged={refresh} /></TabsContent>
          <TabsContent value="availability" className="mt-4">
            <AvailabilityTab course={course} members={data.members} assigned={data.assigned} userId={identity?.userId} onChanged={refresh} />
          </TabsContent>
          <TabsContent value="learners" className="mt-4">
            <LearnersTab course={course} lessons={data.lessons} members={data.members} assigned={data.assigned} progress={data.progress} />
          </TabsContent>
        </Tabs>
      </div>

      <CourseFormDialog open={detailsOpen} onOpenChange={setDetailsOpen} course={course} userId={identity?.userId} onSaved={() => void refresh()} />
    </AdminPage>
  );
}

/* ----------------------------- Lessons ----------------------------- */

type QuestionDraft = { prompt: string; options: string[]; correct_index: number; explanation: string };
const emptyQuestion = (): QuestionDraft => ({ prompt: "", options: ["", ""], correct_index: 0, explanation: "" });
const emptyLesson = { title: "", summary: "", lesson_type: "video" as LessonType, content_url: "", allow_download: true, duration_minutes: "", pass_percent: "70" };
type LessonForm = typeof emptyLesson;

function LessonsTab({ courseId, lessons, onChanged }: { courseId: string; lessons: Lesson[]; onChanged: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [deleting, setDeleting] = useState<Lesson | null>(null);

  const reorder = useMutation({
    mutationFn: async ({ index, direction }: { index: number; direction: -1 | 1 }) => {
      const order = [...lessons];
      const target = index + direction;
      const moved = order[index];
      const other = order[target];
      if (!moved || !other) return;
      order[index] = other;
      order[target] = moved;
      const changes = order.map((l, i) => ({ id: l.id, position: i, was: l.position })).filter((c) => c.position !== c.was);
      for (const change of changes) {
        const { error } = await supabase.from("wcbn_course_lessons").update({ position: change.position }).eq("id", change.id);
        if (error) throw error;
      }
    },
    onSuccess: () => void onChanged(),
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (lesson: Lesson) => {
      const { error } = await supabase.from("wcbn_course_lessons").delete().eq("id", lesson.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Lesson deleted"); setDeleting(null); void onChanged(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => { setEditing(null); setOpen(true); }}><Plus className="size-4" /> Add lesson</Button>
      </div>
      {lessons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No lessons yet. Add a video, slides, a document or a quiz.
        </div>
      ) : (
        <ol className="space-y-2">
          {lessons.map((lesson, index) => {
            const meta = lessonTypeMeta(lesson.lesson_type);
            const source = resolveContent(lesson.content_url);
            return (
              <li key={lesson.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><meta.icon className="size-4" /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{index + 1}. {lesson.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {meta.label}
                    {lesson.lesson_type === "quiz" ? ` · Pass mark ${lesson.pass_percent}%` : source ? ` · ${source.provider}` : " · No link yet"}
                    {formatMinutes(lesson.duration_minutes) ? ` · ${formatMinutes(lesson.duration_minutes)}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <Button variant="ghost" size="icon" className="size-8" disabled={index === 0 || reorder.isPending} onClick={() => reorder.mutate({ index, direction: -1 })} aria-label={`Move ${lesson.title} up`}><ArrowUp className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8" disabled={index === lessons.length - 1 || reorder.isPending} onClick={() => reorder.mutate({ index, direction: 1 })} aria-label={`Move ${lesson.title} down`}><ArrowDown className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditing(lesson); setOpen(true); }} aria-label={`Edit ${lesson.title}`}><Pencil className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => setDeleting(lesson)} aria-label={`Delete ${lesson.title}`}><Trash2 className="size-4" /></Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <LessonDialog open={open} onOpenChange={setOpen} courseId={courseId} lesson={editing} nextPosition={lessons.length} onSaved={() => void onChanged()} />

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Members' progress on this lesson is removed too.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove.mutate(deleting)}>Delete lesson</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function LessonDialog({ open, onOpenChange, courseId, lesson, nextPosition, onSaved }: {
  open: boolean; onOpenChange: (open: boolean) => void; courseId: string; lesson: Lesson | null; nextPosition: number; onSaved: () => void;
}) {
  const [form, setForm] = useState<LessonForm>(emptyLesson);
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
  const set = <K extends keyof LessonForm>(key: K, value: LessonForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const isQuiz = form.lesson_type === "quiz";
  const source = isQuiz ? null : resolveContent(form.content_url);

  useEffect(() => {
    if (!open) return;
    setForm(lesson ? {
      title: lesson.title, summary: lesson.summary ?? "", lesson_type: lessonTypeMeta(lesson.lesson_type).value, content_url: lesson.content_url ?? "",
      allow_download: lesson.allow_download, duration_minutes: lesson.duration_minutes ? String(lesson.duration_minutes) : "", pass_percent: String(lesson.pass_percent),
    } : emptyLesson);
    setQuestions([emptyQuestion()]);
    if (lesson?.lesson_type !== "quiz") return;
    let cancelled = false;
    void supabase.from("wcbn_quiz_questions").select("prompt, options, correct_index, explanation").eq("lesson_id", lesson.id).order("position").then(({ data }) => {
      if (cancelled || !data?.length) return;
      setQuestions(data.map((q) => ({ prompt: q.prompt, options: Array.isArray(q.options) ? q.options.map(String) : ["", ""], correct_index: q.correct_index, explanation: q.explanation ?? "" })));
    });
    return () => { cancelled = true; };
  }, [open, lesson]);

  const patchQuestion = (index: number, patch: Partial<QuestionDraft>) => setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, ...patch } : q)));

  const save = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) throw new Error("Give the lesson a title.");
      const cleaned = questions.map((q) => {
        const kept = q.options.map((o, i) => ({ text: o.trim(), i })).filter((o) => o.text);
        return { prompt: q.prompt.trim(), options: kept.map((o) => o.text), correct_index: kept.findIndex((o) => o.i === q.correct_index), explanation: q.explanation.trim() || null };
      });
      if (isQuiz) {
        if (cleaned.length === 0) throw new Error("Add at least one question.");
        cleaned.forEach((q, i) => {
          if (!q.prompt) throw new Error(`Question ${i + 1} needs its question text.`);
          if (q.options.length < 2) throw new Error(`Question ${i + 1} needs at least two answers.`);
          if (q.correct_index < 0) throw new Error(`Choose the correct answer for question ${i + 1}.`);
        });
      } else if (!form.content_url.trim()) {
        throw new Error("Paste the link to the lesson content.");
      }
      const pass = Math.min(100, Math.max(1, Number.parseInt(form.pass_percent, 10) || 70));
      const payload = {
        title: form.title.trim(), summary: form.summary.trim() || null, lesson_type: form.lesson_type,
        content_url: isQuiz ? null : form.content_url.trim(), allow_download: form.allow_download,
        duration_minutes: form.duration_minutes ? Math.max(0, Number.parseInt(form.duration_minutes, 10) || 0) : null, pass_percent: pass,
      };
      const query = lesson
        ? supabase.from("wcbn_course_lessons").update(payload).eq("id", lesson.id)
        : supabase.from("wcbn_course_lessons").insert({ ...payload, course_id: courseId, position: nextPosition });
      const { data: saved, error } = await query.select("id").single();
      if (error) throw error;
      const { error: clearError } = await supabase.from("wcbn_quiz_questions").delete().eq("lesson_id", saved.id);
      if (clearError) throw clearError;
      if (isQuiz) {
        const { error: insertError } = await supabase.from("wcbn_quiz_questions").insert(cleaned.map((q, position) => ({ ...q, lesson_id: saved.id, position })));
        if (insertError) throw insertError;
      }
    },
    onSuccess: () => { toast.success(lesson ? "Lesson updated" : "Lesson added"); onOpenChange(false); onSaved(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{lesson ? "Edit lesson" : "Add lesson"}</DialogTitle>
          <DialogDescription>Content stays on YouTube or your drive and plays inside the member portal.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Lesson type" className="md:col-span-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LESSON_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  aria-pressed={form.lesson_type === type.value}
                  onClick={() => set("lesson_type", type.value)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${form.lesson_type === type.value ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}
                >
                  <type.icon className="size-4" /> {type.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Lesson title" className="md:col-span-2"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Notes for the learner" className="md:col-span-2"><Textarea rows={2} value={form.summary} onChange={(e) => set("summary", e.target.value)} placeholder="Optional: what this lesson covers" /></Field>

          {isQuiz ? (
            <Field label="Pass mark (%)"><Input type="number" min={1} max={100} value={form.pass_percent} onChange={(e) => set("pass_percent", e.target.value)} /></Field>
          ) : (
            <>
              <Field label="Content link" className="md:col-span-2">
                <Input value={form.content_url} onChange={(e) => set("content_url", e.target.value)} placeholder="https://www.youtube.com/watch?v=… or https://drive.google.com/file/d/…" />
                <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" />
                  <span>{lessonTypeMeta(form.lesson_type).hint} Drive files must be shared as “Anyone with the link”; YouTube videos as Public or Unlisted.</span>
                </p>
              </Field>
              <Field label="Length (minutes)"><Input type="number" min={0} value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} /></Field>
              <label className="flex items-center justify-between gap-4 rounded-xl border border-border px-3.5 py-2.5 md:self-end">
                <span className="text-sm font-semibold text-foreground">Allow download</span>
                <Switch checked={form.allow_download} onCheckedChange={(v) => set("allow_download", v)} />
              </label>
              {form.content_url.trim() ? (
                <div className="md:col-span-2">
                  {source?.embedUrl ? (
                    <>
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-success"><CheckCircle2 className="size-4" /> {source.provider} link recognised — this is how members will see it</p>
                      <div className={`overflow-hidden rounded-xl bg-ink ${form.lesson_type === "document" ? "h-80" : "aspect-video"}`}>
                        {source.mode === "video"
                          ? <video src={source.embedUrl} controls preload="none" className="size-full" />
                          : <iframe src={source.embedUrl} title="Lesson preview" loading="lazy" className="size-full border-0" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
                      </div>
                    </>
                  ) : (
                    <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-3 text-xs text-foreground">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
                      This link can't be shown inside the portal, so members will open it in a new tab. Use a YouTube, Vimeo, Google Drive, Google Slides/Docs or PDF link to play it in place.
                    </p>
                  )}
                </div>
              ) : null}
            </>
          )}
        </div>

        {isQuiz ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Questions</p>
            {questions.map((q, qi) => (
              <div key={qi} className="space-y-3 rounded-xl border border-border p-3.5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <Input value={q.prompt} onChange={(e) => patchQuestion(qi, { prompt: e.target.value })} placeholder={`Question ${qi + 1}`} aria-label={`Question ${qi + 1}`} />
                  <Button variant="ghost" size="icon" disabled={questions.length === 1} onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))} aria-label={`Remove question ${qi + 1}`}><Trash2 className="size-4" /></Button>
                </div>
                <div className="space-y-2">
                  {q.options.map((option, oi) => (
                    <div key={oi} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                      <input
                        type="radio" name={`correct-${qi}`} checked={q.correct_index === oi} onChange={() => patchQuestion(qi, { correct_index: oi })}
                        className="size-4 accent-primary" aria-label={`Answer ${oi + 1} is correct`}
                      />
                      <Input value={option} onChange={(e) => patchQuestion(qi, { options: q.options.map((o, i) => (i === oi ? e.target.value : o)) })} placeholder={`Answer ${oi + 1}`} aria-label={`Question ${qi + 1} answer ${oi + 1}`} />
                      <Button
                        variant="ghost" size="icon" className="size-8" disabled={q.options.length <= 2} aria-label={`Remove answer ${oi + 1}`}
                        onClick={() => patchQuestion(qi, { options: q.options.filter((_, i) => i !== oi), correct_index: q.correct_index === oi ? 0 : q.correct_index > oi ? q.correct_index - 1 : q.correct_index })}
                      ><X className="size-4" /></Button>
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground">Select the circle next to the correct answer.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
                  <Button variant="outline" size="sm" disabled={q.options.length >= 6} onClick={() => patchQuestion(qi, { options: [...q.options, ""] })}><Plus className="size-4" /> Add answer</Button>
                  <Input value={q.explanation} onChange={(e) => patchQuestion(qi, { explanation: e.target.value })} placeholder="Explanation shown after marking (optional)" aria-label={`Question ${qi + 1} explanation`} />
                </div>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}><Plus className="size-4" /> Add question</Button>
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : lesson ? "Save lesson" : "Add lesson"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- Availability --------------------------- */

function AvailabilityTab({ course, members, assigned, userId, onChanged }: {
  course: Course; members: MemberRow[]; assigned: string[]; userId: string | undefined; onChanged: () => Promise<unknown>;
}) {
  const [search, setSearch] = useState("");

  const setAudience = useMutation({
    mutationFn: async (audience: string[]) => {
      const { error } = await supabase.from("wcbn_courses").update({ audience }).eq("id", course.id);
      if (error) throw error;
    },
    onSuccess: () => void onChanged(),
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleMember = useMutation({
    mutationFn: async ({ memberId, on }: { memberId: string; on: boolean }) => {
      const { error } = on
        ? await supabase.from("wcbn_course_assignments").insert({ course_id: course.id, member_id: memberId, assigned_by: userId ?? null })
        : await supabase.from("wcbn_course_assignments").delete().eq("course_id", course.id).eq("member_id", memberId);
      if (error) throw error;
    },
    onSuccess: () => void onChanged(),
    onError: (e: Error) => toast.error(e.message),
  });

  const term = search.trim().toLowerCase();
  const shown = members.filter((m) => !term || m.name.toLowerCase().includes(term) || m.email.toLowerCase().includes(term));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <h3 className="text-sm font-bold text-foreground">Whole tracks</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Every active member of a ticked track can take this course.</p>
        <div className="mt-4 space-y-2">
          {COURSE_TRACKS.map((track) => {
            const checked = course.audience.includes(track.value);
            const count = members.filter((m) => m.track === track.value).length;
            return (
              <label key={track.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition ${checked ? "border-primary bg-primary/10" : "border-border"}`}>
                <Checkbox checked={checked} disabled={setAudience.isPending} onCheckedChange={(v) => setAudience.mutate(v ? [...course.audience, track.value] : course.audience.filter((a) => a !== track.value))} />
                <span className="min-w-0 flex-1 text-sm font-semibold text-foreground">All {track.label.toLowerCase()}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{count} active</span>
              </label>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <h3 className="text-sm font-bold text-foreground">Individual members</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Open the course to specific members, whatever their track.</p>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members" className="pl-9" aria-label="Search members" />
        </div>
        <ul className="mt-3 max-h-96 space-y-1 overflow-y-auto">
          {shown.length === 0 ? <li className="py-6 text-center text-xs text-muted-foreground">{members.length === 0 ? "There are no active members yet." : "No member matches your search."}</li> : null}
          {shown.map((m) => {
            const viaTrack = course.audience.includes(m.track);
            const picked = assigned.includes(m.id);
            return (
              <li key={m.id}>
                <label className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-muted/60">
                  <Checkbox checked={picked} disabled={toggleMember.isPending} onCheckedChange={(v) => toggleMember.mutate({ memberId: m.id, on: !!v })} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{m.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{m.email}</span>
                  </span>
                  <span className="shrink-0 text-right text-[11px] font-medium capitalize text-muted-foreground">
                    {m.track}{viaTrack ? <span className="block text-success">Included by track</span> : null}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/* ----------------------------- Learners ----------------------------- */

function LearnersTab({ course, lessons, members, assigned, progress }: {
  course: Course; lessons: Lesson[]; members: MemberRow[]; assigned: string[]; progress: ProgressRow[];
}) {
  const lessonIds = new Set(lessons.map((l) => l.id));
  const rows = members
    .filter((m) => course.audience.includes(m.track) || assigned.includes(m.id) || progress.some((p) => p.member_id === m.id))
    .map((m) => {
      const mine = progress.filter((p) => p.member_id === m.id && lessonIds.has(p.lesson_id));
      const done = mine.filter((p) => p.completed_at).length;
      const scores = mine.map((p) => p.quiz_score).filter((s): s is number => s != null);
      const last = mine.map((p) => p.updated_at).sort().at(-1) ?? null;
      return {
        member: m, done, percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
        quiz: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null, last,
      };
    })
    .sort((a, b) => b.percent - a.percent || a.member.name.localeCompare(b.member.name));
  const finished = rows.filter((r) => lessons.length > 0 && r.done === lessons.length).length;
  const started = rows.filter((r) => r.last).length;

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{rows.length} with access · {started} started · {finished} completed</p>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">No member has access to this course yet. Set it under “Availability”.</div>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.member.id} className="grid gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{r.member.name}</p>
                <p className="truncate text-[11px] capitalize text-muted-foreground">{r.member.track}{r.member.email ? ` · ${r.member.email}` : ""}</p>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px] font-semibold">
                  <span className="text-muted-foreground">{r.done} of {lessons.length} lessons</span>
                  <span className="text-primary">{r.percent}%</span>
                </div>
                <Progress value={r.percent} className="h-1.5" />
              </div>
              <div className="text-[11px] text-muted-foreground sm:text-right">
                <p className="font-semibold text-foreground">{!r.last ? "Not started" : r.percent === 100 ? "Completed" : "In progress"}</p>
                <p>{r.quiz != null ? `Quiz average ${r.quiz}%` : "No quiz taken"}{r.last ? ` · ${new Date(r.last).toLocaleDateString()}` : ""}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
