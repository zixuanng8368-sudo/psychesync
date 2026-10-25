import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  checkPractitionerDeletionSafety,
  deletePractitionerAccount,
} from "@/data-mutate/practitioner";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET: Checks whether a practitioner is safe to delete.
 */
export async function GET(
  _request: NextRequest,
  { params }: RouteParams,
) {
  try {
    await requireRole(["ADMIN"]);
    const { id } = await params;

    const safety = await checkPractitionerDeletionSafety(id);
    return NextResponse.json({ success: true, safety });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to verify safety.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}

/**
 * DELETE: Deletes a practitioner account and Auth credentials.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams,
) {
  try {
    await requireRole(["ADMIN"]);
    const { id } = await params;

    const result = await deletePractitionerAccount(id);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Practitioner deleted successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete practitioner.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}
