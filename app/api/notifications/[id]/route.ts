import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  deleteNotification,
  markNotificationAsRead,
} from "@/data-mutate/notification";

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const { id } = await context.params;
    const result = await markNotificationAsRead(Number(id));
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

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const { id } = await context.params;
    const result = await deleteNotification(Number(id));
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
