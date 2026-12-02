import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { updatePractitionerAvailability } from "@/data-mutate/availability";
import { DayAvailability } from "@/type/availability";

export async function PUT(req: NextRequest) {
  try {
    await requireRole(["PRACTITIONER"]);
    const body = (await req.json()) as { days?: DayAvailability[] };

    if (!Array.isArray(body?.days)) {
      return NextResponse.json(
        { success: false, error: "Invalid availability payload." },
        { status: 400 },
      );
    }

    const result = await updatePractitionerAvailability(body.days);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to save availability." },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("API error in PUT /api/availability:", err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Internal server error.",
      },
      { status: 500 },
    );
  }
}
