import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field, Native } from "@/components/wcbn/form-field";
import { supabase } from "@/integrations/supabase/client";
import { COURSE_FIELDS, COURSE_LEVELS, COURSE_TRACKS, type Course } from "@/lib/learning";
import { uploadCover } from "@/lib/wcbn-content";

const empty = { title: "", summary: "", description: "", cover_image_url: "", level: "All levels", audience: [] as string[], sequential: false, status: "draft" };
type Form = typeof empty;

/** Create or edit a course's details and who it is available to. */
export function CourseFormDialog({ open, onOpenChange, course, userId, onSaved }: {
  open: boolean; onOpenChange: (open: boolean) => void; course: Course | null; userId: string | undefined; onSaved: (course: Course) => void;
}) {
  const [form, setForm] = useState<Form>(empty);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!open) return;
    setForm(course ? {
      title: course.title, summary: course.summary ?? "", description: course.description ?? "", cover_image_url: course.cover_image_url ?? "",
      level: course.level, audience: course.audience, sequential: course.sequential, status: course.status,
    } : empty);
  }, [open, course]);

  const save = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) throw new Error("Give the course a title.");
      const payload = {
        title: form.title.trim(), summary: form.summary.trim() || null, description: form.description.trim() || null,
        cover_image_url: form.cover_image_url.trim() || null, level: form.level, audience: form.audience,
        sequential: form.sequential, status: form.status,
      };
      const query = course
        ? supabase.from("wcbn_courses").update(payload).eq("id", course.id)
        : supabase.from("wcbn_courses").insert({ ...payload, created_by: userId ?? null });
      const { data, error } = await query.select(COURSE_FIELDS).single();
      if (error) throw error;
      return data as Course;
    },
    onSuccess: (saved) => { toast.success(course ? "Course updated" : "Course created"); onOpenChange(false); onSaved(saved); },
    onError: (e: Error) => toast.error(e.message),
  });

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try { set("cover_image_url", await uploadCover("courses", file)); toast.success("Cover image uploaded"); }
    catch (e) { toast.error((e as Error).message); }
    finally { setUploading(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{course ? "Edit course" : "New course"}</DialogTitle>
          <DialogDescription>Set the course details and who can take it. Lessons are added next.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Course title" className="md:col-span-2"><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Raising your first round" /></Field>
          <Field label="Short summary" className="md:col-span-2"><Input value={form.summary} onChange={(e) => set("summary", e.target.value)} placeholder="One line shown on the course card" /></Field>
          <Field label="About this course" className="md:col-span-2"><Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
          <Field label="Level"><Native value={form.level} onChange={(v) => set("level", v)} options={COURSE_LEVELS.map((l) => [l, l])} /></Field>
          <Field label="Status"><Native value={form.status} onChange={(v) => set("status", v)} options={[["draft", "Draft (hidden)"], ["published", "Published"]]} /></Field>
          <Field label="Cover image" className="md:col-span-2">
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Input value={form.cover_image_url} onChange={(e) => set("cover_image_url", e.target.value)} placeholder="Paste an image link, or upload" />
              <Input type="file" accept="image/*" disabled={uploading} onChange={(e) => void onFile(e.target.files?.[0])} className="sm:w-56" />
            </div>
          </Field>
          <Field label="Available to" className="md:col-span-2">
            <div className="grid gap-2 sm:grid-cols-3">
              {COURSE_TRACKS.map((track) => {
                const checked = form.audience.includes(track.value);
                return (
                  <label key={track.value} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${checked ? "border-primary bg-primary/10" : "border-border"}`}>
                    <Checkbox checked={checked} onCheckedChange={(v) => set("audience", v ? [...form.audience, track.value] : form.audience.filter((a) => a !== track.value))} />
                    All {track.label.toLowerCase()}
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Leave all unticked to open the course only to members you pick one by one, under “Availability”.</p>
          </Field>
          <label className="flex items-center justify-between gap-4 rounded-xl border border-border px-3.5 py-3 md:col-span-2">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">Lessons must be taken in order</span>
              <span className="block text-xs text-muted-foreground">A lesson opens only after the ones before it are completed.</span>
            </span>
            <Switch checked={form.sequential} onCheckedChange={(v) => set("sequential", v)} />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || uploading}>{save.isPending ? "Saving…" : course ? "Save changes" : "Create course"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
