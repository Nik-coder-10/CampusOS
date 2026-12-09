import { Info } from "lucide-react";
import { DemoBadge } from "@campusos/ui";
import { formatDate } from "@/lib/format";
import type { StudentProfile } from "@campusos/shared-types";

export function WelcomeSection({
  profile,
  generatedAt,
}: {
  profile: StudentProfile;
  generatedAt: string;
}) {
  const firstName = profile.fullName.split(" ")[0] ?? "student";

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              Student workspace
            </span>
            <DemoBadge />
          </div>
          <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.035em] sm:text-[30px]">
            Good to see you, {firstName}.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile.program} <span className="px-1.5 text-border">·</span> Semester {profile.semester}
            <span className="px-1.5 text-border">·</span> {profile.enrollmentNumber}
          </p>
        </div>
        <p className="text-xs text-muted-foreground sm:text-right">
          {formatDate(generatedAt)}
          <span className="mt-0.5 block">Snapshot generated locally</span>
        </p>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-warning/25 bg-warning/[0.06] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
        <p>
          <span className="font-medium text-foreground">Demo workspace.</span> Every figure on this
          page is fictional and marked <code className="font-mono text-[11px]">source: &quot;demo&quot;</code>.
          CampusOS does not read, modify or submit anything to the JECRC Mastersoft ERP in this build.
        </p>
      </div>
    </section>
  );
}
