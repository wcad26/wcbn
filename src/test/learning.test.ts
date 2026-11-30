import { describe, expect, it } from "vitest";
import { courseProgress, isLessonLocked, resolveContent } from "@/lib/learning";

describe("course links play inside the portal", () => {
  it("turns YouTube links into an in-app player", () => {
    for (const link of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?si=abc", "https://youtube.com/shorts/dQw4w9WgXcQ"]) {
      const source = resolveContent(link);
      expect(source?.mode).toBe("frame");
      expect(source?.embedUrl).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    }
  });

  it("previews Drive files in place and offers a download", () => {
    const source = resolveContent("https://drive.google.com/file/d/1AbC_dEf-123/view?usp=sharing");
    expect(source?.embedUrl).toBe("https://drive.google.com/file/d/1AbC_dEf-123/preview");
    expect(source?.downloadUrl).toBe("https://drive.google.com/uc?export=download&id=1AbC_dEf-123");
  });

  it("previews Google Slides in place", () => {
    const source = resolveContent("https://docs.google.com/presentation/d/1SlideId/edit#slide=id.p");
    expect(source?.provider).toBe("Google Slides");
    expect(source?.embedUrl).toContain("https://docs.google.com/presentation/d/1SlideId/embed");
  });

  it("falls back to a link out for sites that cannot be shown in place", () => {
    expect(resolveContent("https://example.com/some-page")?.mode).toBe("link");
    expect(resolveContent("")).toBeNull();
  });
});

describe("lesson and course completion", () => {
  const lessons = [
    { id: "a", position: 0 }, { id: "b", position: 1 }, { id: "c", position: 2 }, { id: "d", position: 3 },
  ];

  it("counts a course complete only when every lesson is complete", () => {
    expect(courseProgress(lessons, ["a"])).toMatchObject({ done: 1, total: 4, percent: 25, complete: false, nextLessonId: "b" });
    expect(courseProgress(lessons, ["a", "b", "c", "d"])).toMatchObject({ percent: 100, complete: true, nextLessonId: null });
    expect(courseProgress([], []).complete).toBe(false);
  });

  it("locks later lessons until earlier ones are done when a course is taken in order", () => {
    expect(isLessonLocked(lessons, ["a"], "b", true)).toBe(false);
    expect(isLessonLocked(lessons, ["a"], "c", true)).toBe(true);
    expect(isLessonLocked(lessons, [], "d", false)).toBe(false);
  });
});
