import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, Building2, Calendar, ChevronRight, MapPin, Search } from "lucide-react";
import { MemberPage } from "@/components/wcbn/admin-page";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/wcbn";
import { EMPLOYMENT_TYPE_LABELS, LOCATION_TYPE_LABELS, type WcbnJob } from "@/lib/wcbn-jobs";

/** Read-only board of every job published by WCBN businesses. */
export function JobBoard() {
  const [search, setSearch] = useState("");

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["portal", "job-board"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wcbn_jobs")
        .select("*, wcbn_businesses(id, display_name, slug, logo_url, sector, country, city)")
        .eq("status", "published")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as WcbnJob[];
    },
  });

  const term = search.trim().toLowerCase();
  const filtered = jobs.filter(
    (j) =>
      !term ||
      [j.title, j.department, j.city, j.country, j.wcbn_businesses?.display_name]
        .some((v) => (v || "").toLowerCase().includes(term)),
  );

  return (
    <MemberPage title="Jobs Board" description="Open roles posted by businesses across the World Changers Business Network.">
      <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-card">
        <div className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, business or city..."
              aria-label="Search jobs"
              className="h-10 rounded-xl pl-9"
            />
          </div>
          <span className="text-xs text-muted-foreground">
            Showing {filtered.length} of {jobs.length} roles
          </span>
        </div>

        {isLoading ? (
          <div className="mt-4 space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : !filtered.length ? (
          <div className="space-y-3 py-16 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <Briefcase className="size-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">{jobs.length ? "No roles match your search" : "No open roles yet"}</h3>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground">
              Roles posted by WCBN businesses will appear here as soon as they are published.
            </p>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-border/60">
            {filtered.map((job) => (
              <li key={job.id}>
                <Link
                  to="/jobs/$slug"
                  params={{ slug: job.slug }}
                  target="_blank"
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-4 transition hover:bg-muted/40"
                >
                  <div className="min-w-0 space-y-1.5">
                    <h3 className="truncate text-base font-bold text-foreground">{job.title}</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-xs">
                        {EMPLOYMENT_TYPE_LABELS[job.employment_type] || job.employment_type}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {LOCATION_TYPE_LABELS[job.location_type] || job.location_type}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Building2 className="size-3.5 text-primary" />
                        {job.wcbn_businesses?.display_name || "WCBN business"}
                      </span>
                      {(job.city || job.country) && (
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3.5 text-primary" />
                          {[job.city, job.country].filter(Boolean).join(", ")}
                        </span>
                      )}
                      {job.salary_min ? (
                        <span className="font-semibold text-foreground/80">
                          {money(job.salary_min, job.currency_code)}
                          {job.salary_max ? ` – ${money(job.salary_max, job.currency_code)}` : "+"}
                        </span>
                      ) : null}
                      {job.deadline && (
                        <span className="flex items-center gap-1">
                          <Calendar className="size-3.5" />
                          Deadline: {new Date(job.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MemberPage>
  );
}
