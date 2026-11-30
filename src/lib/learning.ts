import type { LucideIcon } from "lucide-react";
import { FileText, HelpCircle, PlayCircle, Presentation } from "lucide-react";

export type LessonType = "video" | "slides" | "document" | "quiz";
export type CourseTrack = "entrepreneur" | "investor" | "mentor";

export const COURSE_TRACKS: { value: CourseTrack; label: string }[] = [
  { value: "entrepreneur", label: "Entrepreneurs" },
  { value: "investor", label: "Investors" },
  { value: "mentor", label: "Mentors" },
];

export const COURSE_LEVELS = ["All levels", "Beginner", "Intermediate", "Advanced"] as const;

export const LESSON_TYPES: { value: LessonType; label: string; icon: LucideIcon; hint: string }[] = [
  { value: "video", label: "Video", icon: PlayCircle, hint: "Paste a YouTube, Vimeo or Google Drive video link." },
  { value: "slides", label: "Slides", icon: Presentation, hint: "Paste a Google Slides or Drive link to the presentation." },
  { value: "document", label: "Document", icon: FileText, hint: "Paste a Google Drive, Google Docs or PDF link." },
  { value: "quiz", label: "Quiz", icon: HelpCircle, hint: "Add questions below. Members must reach the pass mark." },
];

export function lessonTypeMeta(type: string) {
  return LESSON_TYPES.find((t) => t.value === type) ?? LESSON_TYPES[0]!;
}

export type Course = {
  id: string; title: string; summary: string | null; description: string | null; cover_image_url: string | null;
  level: string; audience: string[]; sequential: boolean; status: string; created_at: string; updated_at: string;
};

export type Lesson = {
  id: string; course_id: string; title: string; summary: string | null; lesson_type: string; content_url: string | null;
  allow_download: boolean; duration_minutes: number | null; pass_percent: number; position: number;
};

export type LessonProgress = {
  lesson_id: string; course_id: string; completed_at: string | null; quiz_score: number | null;
  quiz_passed: boolean | null; attempts: number; updated_at: string;
};

export const COURSE_FIELDS = "id, title, summary, description, cover_image_url, level, audience, sequential, status, created_at, updated_at";
export const LESSON_FIELDS = "id, course_id, title, summary, lesson_type, content_url, allow_download, duration_minutes, pass_percent, position";
export const PROGRESS_FIELDS = "lesson_id, course_id, completed_at, quiz_score, quiz_passed, attempts, updated_at";

export type ContentSource = {
  /** Where the content comes from, for the label shown to leadership. */
  provider: "YouTube" | "Vimeo" | "Google Drive" | "Google Slides" | "Google Docs" | "Google Sheets" | "File" | "Link";
  /** How the portal shows it: an embedded frame, a native video player, or only a link out. */
  mode: "frame" | "video" | "link";
  /** Address played inside the portal, or null when the link cannot be shown in place. */
  embedUrl: string | null;
  /** Direct download address when the host offers one. */
  downloadUrl: string | null;
};

const YT_ID = /^[A-Za-z0-9_-]{6,}$/;

/** Turns the link leadership pasted (YouTube, Drive, Google Docs/Slides, Vimeo, a file) into something the portal can play in place. */
export function resolveContent(raw: string | null | undefined): ContentSource | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "").toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);
  const link: ContentSource = { provider: "Link", mode: "link", embedUrl: null, downloadUrl: null };

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    const list = url.searchParams.get("list");
    let id = host === "youtu.be" ? parts[0] : url.searchParams.get("v");
    if (!id && ["embed", "shorts", "live", "v"].includes(parts[0] ?? "")) id = parts[1];
    if (id && id !== "videoseries" && YT_ID.test(id)) {
      const start = Number.parseInt(url.searchParams.get("t") ?? url.searchParams.get("start") ?? "", 10);
      const query = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" });
      if (Number.isFinite(start) && start > 0) query.set("start", String(start));
      return { provider: "YouTube", mode: "frame", embedUrl: `https://www.youtube-nocookie.com/embed/${id}?${query}`, downloadUrl: null };
    }
    if (list) return { provider: "YouTube", mode: "frame", embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&rel=0`, downloadUrl: null };
    return link;
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = parts.find((p) => /^\d+$/.test(p));
    return id ? { provider: "Vimeo", mode: "frame", embedUrl: `https://player.vimeo.com/video/${id}`, downloadUrl: null } : link;
  }

  if (host === "drive.google.com") {
    if (parts[0] === "drive" && parts[1] === "folders" && parts[2]) {
      return { provider: "Google Drive", mode: "frame", embedUrl: `https://drive.google.com/embeddedfolderview?id=${parts[2]}#list`, downloadUrl: null };
    }
    const id = parts[0] === "file" && parts[1] === "d" ? parts[2] : url.searchParams.get("id");
    if (!id) return link;
    return {
      provider: "Google Drive", mode: "frame",
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    };
  }

  if (host === "docs.google.com" && parts[1] === "d" && parts[2]) {
    const base = `https://docs.google.com/${parts[0]}/d/${parts[2]}`;
    if (parts[0] === "presentation") return { provider: "Google Slides", mode: "frame", embedUrl: `${base}/embed?start=false&loop=false&delayms=3000`, downloadUrl: `${base}/export/pdf` };
    if (parts[0] === "document") return { provider: "Google Docs", mode: "frame", embedUrl: `${base}/preview`, downloadUrl: `${base}/export?format=pdf` };
    if (parts[0] === "spreadsheets") return { provider: "Google Sheets", mode: "frame", embedUrl: `${base}/preview`, downloadUrl: `${base}/export?format=xlsx` };
    return link;
  }

  const file = url.pathname.toLowerCase();
  if (/\.(mp4|webm|ogg|m4v)$/.test(file)) return { provider: "File", mode: "video", embedUrl: url.toString(), downloadUrl: url.toString() };
  if (file.endsWith(".pdf")) return { provider: "File", mode: "frame", embedUrl: url.toString(), downloadUrl: url.toString() };
  if (/\.(pptx?|docx?|xlsx?)$/.test(file)) {
    return { provider: "File", mode: "frame", embedUrl: `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url.toString())}`, downloadUrl: url.toString() };
  }
  return { ...link, embedUrl: null, downloadUrl: null };
}

export function sortLessons<T extends { position: number }>(lessons: T[]): T[] {
  return [...lessons].sort((a, b) => a.position - b.position);
}

export type CourseProgress = { done: number; total: number; percent: number; complete: boolean; nextLessonId: string | null };

/** A course is complete only when every one of its lessons is complete; an empty course is never complete. */
export function courseProgress(lessons: { id: string; position: number }[], completedLessonIds: Iterable<string>): CourseProgress {
  const doneIds = new Set(completedLessonIds);
  const ordered = sortLessons(lessons);
  const done = ordered.filter((l) => doneIds.has(l.id)).length;
  const total = ordered.length;
  const next = ordered.find((l) => !doneIds.has(l.id));
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100), complete: total > 0 && done === total, nextLessonId: next?.id ?? null };
}

/** In a course taken in order, a lesson opens only once every earlier lesson is complete. */
export function isLessonLocked(lessons: { id: string; position: number }[], completedLessonIds: Iterable<string>, lessonId: string, sequential: boolean): boolean {
  if (!sequential) return false;
  const doneIds = new Set(completedLessonIds);
  const target = lessons.find((l) => l.id === lessonId);
  if (!target) return false;
  return lessons.some((l) => l.position < target.position && !doneIds.has(l.id));
}

export function formatMinutes(minutes: number | null | undefined) {
  const m = Number(minutes) || 0;
  if (m <= 0) return "";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function audienceLabel(audience: string[]) {
  const labels = COURSE_TRACKS.filter((t) => audience.includes(t.value)).map((t) => t.label);
  return labels.length ? labels.join(", ") : "Selected members only";
}
