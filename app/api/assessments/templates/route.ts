import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAssessmentTemplate } from "@/data-mutate/assessment";

export async function POST(req: NextRequest) {
  try {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const body = await req.json();
    const result = await createAssessmentTemplate(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Internal server error.",
      },
      { status: 500 },
    );
  }
}
