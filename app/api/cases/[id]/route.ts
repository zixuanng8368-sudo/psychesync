import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { closeCase, updateCase } from "@/data-mutate/case";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["PRACTITIONER"]);
    const { id } = await context.params;
    const body = await req.json();

    const result = await updateCase({ ...body, caseId: id });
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

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["PRACTITIONER"]);
    const { id } = await context.params;
    const body = await req.json();

    if (body.action === "close") {
      const result = await closeCase({ ...body, caseId: id });
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 },
        );
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported case action." },
      { status: 400 },
    );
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
