import Link from "next/link";
import { ArrowRight, Pin } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, SourceBadge } from "@campusos/ui";
import { formatDate } from "@/lib/format";
import type { Notice } from "@campusos/shared-types";

export function RecentNotices({ notices }: { notices: Notice[] }) {
  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Recent notices</CardTitle>
          <CardDescription>Latest demo announcements</CardDescription>
        </div>
        <Link href="/notices" className="text-xs font-medium text-accent hover:underline">
          All notices
        </Link>
      </CardHeader>
      <CardContent>
        {notices.length === 0 ? (
          <EmptyState title="No notices" description="There are no demo notices to show." />
        ) : (
          <ul className="divide-y divide-border">
            {notices.map((notice) => (
              <li key={notice.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start gap-2">
                  <p className="flex-1 text-sm font-medium leading-snug">{notice.title}</p>
                  {notice.isPinned ? (
                    <Pin className="h-3.5 w-3.5 shrink-0 text-accent" aria-label="Pinned" />
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {notice.body}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant="default" className="capitalize">
                    {notice.category}
                  </Badge>
                  <SourceBadge source={notice.source} />
                  <span className="text-[10px] text-muted-foreground">{formatDate(notice.publishedAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/notices"
          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          View notice board <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
