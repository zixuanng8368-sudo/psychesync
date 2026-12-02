import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  cancelClientAppointment,
  updateAppointmentMeetingUrl,
  updateAppointmentStatus,
} from "@/data-mutate/appointment";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    if (body.action === "cancel") {
      await requireRole(["CLIENT"]);
      const result = await cancelClientAppointment(id);
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 },
        );
      }
      return NextResponse.json({ success: true });
    }

    if (body.action === "meeting_url") {
      await requireRole(["PRACTITIONER"]);
      const result = await updateAppointmentMeetingUrl(id, body.meetingUrl ?? "");
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 },
        );
      }
      return NextResponse.json({ success: true });
    }

    await requireRole(["PRACTITIONER"]);
    const result = await updateAppointmentStatus(id, body.status);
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
