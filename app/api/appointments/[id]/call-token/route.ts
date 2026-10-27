import { NextRequest, NextResponse } from "next/server";
import { getTelehealthSession } from "@/data-access/telehealth";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json(
        { error: "Appointment ID is required." },
        { status: 400 },
      );
    }

    const { data: session, error } = await getTelehealthSession(id);

    if (error || !session) {
      return NextResponse.json(
        { error: error?.message ?? "Session not found or access denied." },
        { status: 403 },
      );
    }

    const status = session.appointment.appointment_status;
    if (status !== "CONFIRMED" && status !== "COMPLETED") {
      return NextResponse.json(
        {
          error: `Cannot enter consultation: Appointment status is ${status}. Only CONFIRMED sessions can be attended.`,
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      roomId: session.roomId,
      appointmentId: session.appointment.id,
      currentUserId: session.currentUserId,
      currentUserProfileId: session.currentUserProfileId,
      currentUserName: session.currentUserName,
      currentUserRole: session.currentUserRole,
      partnerProfileId: session.partnerProfileId,
      partnerName: session.partnerName,
      partnerImage: session.partnerImage,
      isPractitioner: session.isPractitioner,
      appointmentDate: session.appointment.appointment_date,
      startTime: session.appointment.start_time,
      endTime: session.appointment.end_time,
      serviceName: session.appointment.service?.service_name ?? "Clinical Consultation",
      serviceDuration: session.appointment.service?.duration ?? 50,
      appointmentStatus: session.appointment.appointment_status,
    });
  } catch (err: unknown) {
    console.error("Error generating call token:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
