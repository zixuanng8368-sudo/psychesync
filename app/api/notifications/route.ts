import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  clearAllNotifications,
  markAllNotificationsAsRead,
  notifyTelehealthParticipantJoined,
} from "@/data-mutate/notification";

export async function PATCH() {
  try {
    await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const result = await markAllNotificationsAsRead();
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

export async function DELETE() {
  try {
    await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const result = await clearAllNotifications();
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

export async function POST(req: NextRequest) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER"]);
    const body = await req.json();
    const result = await notifyTelehealthParticipantJoined(body);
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
