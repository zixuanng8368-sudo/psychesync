import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { lockClinicalNote } from "@/data-mutate/clinical-notes";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["PRACTITIONER"]);
    const { id } = await context.params;
    const result = await lockClinicalNote(id);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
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
