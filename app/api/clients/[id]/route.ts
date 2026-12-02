import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  updateClientContact,
  updateClientProfile,
} from "@/data-mutate/client";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const { id } = await context.params;
    const body = await req.json();

    const result =
      body.section === "contact"
        ? await updateClientContact(id, body.input)
        : await updateClientProfile(id, body.input);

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
