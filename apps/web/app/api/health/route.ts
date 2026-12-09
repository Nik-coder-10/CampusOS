import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "campusos-web",
    dataMode: "demo",
    connectorMode: (process.env.ERP_CONNECTOR_MODE ?? "demo").trim().toLowerCase(),
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    timestamp: new Date().toISOString(),
  });
}
