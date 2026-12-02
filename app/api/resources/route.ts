import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createResource } from "@/data-mutate/resource";

export async function POST(req: NextRequest) {
  try {
    await requireRole(["PRACTITIONER"]);
    const body = await req.json();
    const result = await createResource(body);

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
