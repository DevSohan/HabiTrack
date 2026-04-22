import { NextResponse } from "next/server";

const INTERNAL_API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export async function GET() {
  const response = await fetch(`${INTERNAL_API}/cities/columns`, {
    headers: { Accept: "application/json" },
  });
  const body = await response.text();

  return new NextResponse(body, {
    status: response.status,
    headers: { "Content-Type": "application/json" },
  });
}
