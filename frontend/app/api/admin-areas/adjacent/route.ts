import { NextRequest, NextResponse } from "next/server";

const INTERNAL_API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export async function GET(req: NextRequest) {
  const url = `${INTERNAL_API}/admin-areas/adjacent?${req.nextUrl.searchParams.toString()}`;
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  const body = await response.text();

  return new NextResponse(body, {
    status: response.status,
    headers: { "Content-Type": "application/json" },
  });
}
