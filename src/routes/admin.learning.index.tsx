import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpen, Eye, EyeOff, GraduationCap, Layers, MoreHorizontal, Pencil, Plus, Settings2, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { AdminPage } from "@/components/wcbn/admin-page";
import { CourseFormDialog } from "@/components/wcbn/course-form";
import { StatTile } from "@/components/wcbn/stat-tile";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useIdentity } from "@/lib/wcbn";
import { COURSE_FIELDS, audienceLabel, type Course } from "@/lib/learning";

export const Route = createFileRoute("/admin/learning/")({ component: AdminLearning });

function AdminLearning() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: identity } = useIdentity();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "learning"],
    queryFn: async () => {
      const [coursesRes, lessonsRes, progressRes] = await Promise.all([
        supabase.from("wcbn_courses").select(COURSE_FIELDS).order("created_at", { ascending: false }),
        supabase.from("wcbn_course_lessons").select("id, course_id"),
        supabase.from("wcbn_lesson_progress").select("course_id, member_id, completed_at"),
      ]);
      if (coursesRes.error) throw coursesRes.error;
      return { courses: (coursesRes.data ?? []) as Course[], lessons: lessonsRes.data ?? [], progress: progressRes.data ?? [] };
    },
  });

  const courses = data?.courses ?? [];
  const lessons = data?.lessons ?? [];
  const progress = data?.progress ?? [];
  const lessonCount = (id: string) => lessons.filter((l) => l.course_id === id).length;
  const learnerCount = (id: string) => new Set(progress.filter((p) => p.course_id === id).map((p) => p.member_id)).size;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "learning"] });

  const setStatus = useMutation({
    mutationFn: async ({ course, status }: { course: Course; status: string }) => {
      const { error } = await supabase.from("wcbn_courses").update({ status }).eq("id", course.id);
      if (error) throw error;
      return status;
    },
    onSuccess: (status) => { toast.success(status === "published" ? "Course published" : "Course moved back to draft"); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (course: Course) => {
      const { error } = await supabase.from("wcbn_courses").delete().eq("id", course.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Course deleted"); setDeleting(null); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AdminPage action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="size-4" /> New course</Button>}>
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Courses" value={courses.length} detail="Created" icon={BookOpen} />
          <StatTile label="Published" value={courses.filter((c) => c.status === "published").length} detail="Visible to members" icon={Eye} tone="emerald" />
          <StatTile label="Lessons" value={lessons.length} detail="Across all courses" icon={Layers} tone="blue" />
          <StatTile label="Learners" value={new Set(progress.map((p) => p.member_id)).size} detail="Members who started" icon={Users} tone="amber" />
        </div>

        {isLoading ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="size-6" /></span>
            <p className="mt-3 text-sm font-semibold text-foreground">No courses yet</p>
            <p className="mt-1 text-xs text-muted-foreground">Create a course, add its lessons, then publish it to entrepreneurs, investors or chosen members.</p>
            <Button size="sm" className="mt-5" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="size-4" /> New course</Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {courses.map((course) => (
              <li key={course.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                <Link to="/admin/learning/$courseId" params={{ courseId: course.id }} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
                  <span className="relative grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl gradient-brand text-primary-foreground sm:w-28">
                    {course.cover_image_url ? <img src={course.cover_image_url} alt="" loading="lazy" className="size-full object-cover" /> : <GraduationCap className="size-6" />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-foreground sm:text-base">{course.title}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${course.status === "published" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                        {course.status === "published" ? "Published" : "Draft"}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">{audienceLabel(course.audience)}</span>
                    <span className="mt-1 flex flex-wrap gap-x-4 text-[11px] font-medium text-muted-foreground">
                      <span>{lessonCount(course.id)} lessons</span>
                      <span>{learnerCount(course.id)} learners</span>
                      <span>{course.level}</span>
                    </span>
                  </span>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Actions for ${course.title}`}><MoreHorizontal className="size-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => navigate({ to: "/admin/learning/$courseId", params: { courseId: course.id } })}><Settings2 className="size-4" /> Manage lessons</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => { setEditing(course); setFormOpen(true); }}><Pencil className="size-4" /> Edit details</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setStatus.mutate({ course, status: course.status === "published" ? "draft" : "published" })}>
                      {course.status === "published" ? <><EyeOff className="size-4" /> Unpublish</> : <><Eye className="size-4" /> Publish</>}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(course)}><Trash2 className="size-4" /> Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CourseFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        course={editing}
        userId={identity?.userId}
        onSaved={(saved) => { void refresh(); if (!editing) void navigate({ to: "/admin/learning/$courseId", params: { courseId: saved.id } }); }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Its lessons, quizzes and every member's progress on it are removed for good.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove.mutate(deleting)}>Delete course</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  );
}
