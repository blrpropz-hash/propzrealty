import { resolveProjectHighlights } from "@/lib/projectHighlights";
import type { Project } from "@/services/projectService";
import { LANDING_INNER, LANDING_SECTION } from "@/lib/projectLandingLayout";
import ProjectLandingSectionHead from "@/components/projects/ProjectLandingSectionHead";

type Props = {
  project: Project;
};

/** Quick highlights — premium icon cards (6–8). */
export default function ProjectLandingStats({ project }: Props) {
  const highlights = resolveProjectHighlights(project);
  if (!highlights.length) return null;

  return (
    <section id="highlights" className={LANDING_SECTION} aria-label="Project highlights">
      <div className={LANDING_INNER}>
        <ProjectLandingSectionHead
          align="center"
          title="Quick project highlights"
          lead="Key facts buyers check first — layout, possession and compliance."
        />
        <div
          className={`grid gap-3 sm:gap-3.5 ${
            highlights.length >= 7
              ? "grid-cols-2 md:grid-cols-4"
              : highlights.length >= 5
                ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
                : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
          }`}
        >
          {highlights.map(({ label, value, icon: Icon }) => (
            <article
              key={label}
              className="rounded-2xl border border-[#ece4dd] bg-card px-3.5 py-4 text-center shadow-[0_2px_10px_rgba(12,24,20,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(12,24,20,0.08)] sm:px-4 sm:py-5"
            >
              <span className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#f7ebe3] to-[#f3ddd5] text-primary">
                <Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" aria-hidden />
              </span>
              <p className="font-display text-[1.15rem] font-semibold leading-tight text-primary sm:text-[1.3rem]">
                {value || "—"}
              </p>
              <p className="mt-1 font-body text-[0.75rem] font-medium text-muted-foreground sm:text-[0.8rem]">
                {label}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
