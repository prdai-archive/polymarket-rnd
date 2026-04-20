import { NextResponse } from "next/server";
import { z } from "zod";
import { getAllClosedPositions, getProfile } from "@/lib/polymarket/client";
import {
  buildAnalysisReport,
  filterClosedPositions,
  groupClosedPositions,
} from "@/lib/polymarket/analyze";

const requestSchema = z.object({
  address: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/u, "Address must be a 0x-prefixed 40-character hex string."),
  capital: z.number().positive("Capital must be greater than 0."),
  start: z.string().min(1),
  end: z.string().min(1),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join("; ") },
      { status: 400 },
    );
  }

  const { address, capital, start, end } = parsed.data;
  const startDate = new Date(start);
  const endDate = new Date(end);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return NextResponse.json({ error: "Invalid start or end date" }, { status: 400 });
  }
  if (!(startDate.getTime() < endDate.getTime())) {
    return NextResponse.json({ error: "start must be before end" }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const [profile, rows] = await Promise.all([
      getProfile(address, controller.signal),
      getAllClosedPositions(address, controller.signal),
    ]);

    const filtered = filterClosedPositions(rows, startDate, endDate);
    const grouped = groupClosedPositions(filtered);
    const report = buildAnalysisReport(profile, capital, startDate, endDate, grouped);

    return NextResponse.json(report);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
