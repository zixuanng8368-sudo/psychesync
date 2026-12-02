import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  submitAppointmentFeedback,
  updateAppointmentFeedback,
  deleteAppointmentFeedback,
} from "@/data-mutate/feedback";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["CLIENT"]);
    const { id } = await context.params;
    const body = await req.json();

    const result = await submitAppointmentFeedback({
      appointmentId: id,
      rating: Number(body.rating),
      feedbackText: body.feedbackText,
    });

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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["CLIENT"]);
    const { id } = await context.params;
    const body = await req.json();

    const result = await updateAppointmentFeedback({
      appointmentId: id,
      rating: Number(body.rating),
      feedbackText: body.feedbackText,
    });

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
    await requireRole(["CLIENT"]);
    const { id } = await context.params;

    const result = await deleteAppointmentFeedback(id);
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
