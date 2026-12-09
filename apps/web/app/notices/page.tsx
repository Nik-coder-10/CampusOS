import Link from "next/link";
import { Pin } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, SourceBadge, cn } from "@campusos/ui";
import { NoticeManager } from "@/components/forms/notice-manager";
import { PageHeader } from "@/components/page-header";
import { getUserData } from "@/lib/data/views";
import { formatDate } from "@/lib/format";
import { getNoticesPageData } from "@/lib/services/erp-data";
import type { NoticeCategory } from "@campusos/shared-types";

export const dynamic = "force-dynamic";

const CATEGORIES: readonly NoticeCategory[] = [
  "academic",
  "administrative",
  "exam",
  "event",
  "placement",
];

export default async function NoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const active = CATEGORIES.find((item) => item === category);
  const { notices } = await getNoticesPageData(active);
  const userData = await getUserData();
  const ownNotices = active
    ? userData.notices.filter((item) => item.category === active)
    : userData.notices;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notices"
        description="Maintain your own notices, bookmarks and read status. Demo announcements remain fictional."
      />

      <NoticeManager notices={ownNotices} />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/notices"
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs",
            !active
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:bg-muted",
          )}
        >
          All
        </Link>
        {CATEGORIES.map((item) => (
          <Link
            key={item}
            href={`/notices?category=${item}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs capitalize",
              active === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {item}
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notice board</CardTitle>
          <CardDescription>{notices.length} demo announcements</CardDescription>
        </CardHeader>
        <CardContent>
          {notices.length === 0 ? (
            <EmptyState
              title="No notices in this category"
              description="Try another category. No live ERP notices are fetched in this build."
            />
          ) : (
            <ul className="space-y-4">
              {notices.map((notice) => (
                <li key={notice.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-sm font-semibold leading-snug">{notice.title}</h2>
                    {notice.isPinned ? (
                      <Pin className="h-4 w-4 shrink-0 text-accent" aria-label="Pinned notice" />
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{notice.body}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="default" className="capitalize">
                      {notice.category}
                    </Badge>
                    <SourceBadge source={notice.source} />
                    <span className="text-[11px] text-muted-foreground">
                      {formatDate(notice.publishedAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
