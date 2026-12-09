import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().min(1).max(160),
  subjectCode: z.string().max(40).nullable().default(null),
  startsAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid start"),
  endsAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid end"),
  venue: z.string().max(120).default(""),
});

export async function GET() {
  try {
    return NextResponse.json({
      examinations: await getDataStore().listExaminations(await requireUserId()),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid examination", parsed.error.issues);
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const exam = await getDataStore().createExamination(userId, { ...parsed.data, source: "manual" });
    return NextResponse.json({ exam }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
