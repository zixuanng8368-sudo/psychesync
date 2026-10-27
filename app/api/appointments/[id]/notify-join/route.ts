import { NextRequest, NextResponse } from "next/server";
import { getOptionalUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: appointmentId } = await context.params;
    if (!appointmentId) {
      return NextResponse.json(
        { error: "Appointment ID is required." },
        { status: 400 },
      );
    }

    const authUser = await getOptionalUser();
    if (!authUser || !authUser.user || !authUser.userProfileId) {
      return NextResponse.json(
        { error: "Unauthorized: User not authenticated." },
        { status: 401 },
      );
    }

    const supabase = await createClient();

    // Retrieve appointment participant information
    const { data: appointment, error: aptError } = await supabase
      .from("appointment")
      .select(`
        id,
        appointment_status,
        client:user_profile!appointment_client_id_fkey (id, first_name, last_name),
        practitioner:user_profile!appointment_practitioner_id_fkey (id, first_name, last_name)
      `)
      .eq("id", appointmentId)
      .single();

    if (aptError || !appointment) {
      return NextResponse.json(
        { error: "Appointment not found." },
        { status: 404 },
      );
    }

    const clientProfile = appointment.client as unknown as {
      id: string;
      first_name: string | null;
      last_name: string | null;
    } | null;

    const practitionerProfile = appointment.practitioner as unknown as {
      id: string;
      first_name: string | null;
      last_name: string | null;
    } | null;

    const isClient = clientProfile?.id === authUser.userProfileId;
    const isPractitioner = practitionerProfile?.id === authUser.userProfileId;
    const isAdmin = authUser.role === "ADMIN";

    if (!isClient && !isPractitioner && !isAdmin) {
      return NextResponse.json(
        { error: "Forbidden: You are not a designated participant in this appointment." },
        { status: 403 },
      );
    }

    // Determine sender, recipient, title, and target link
    const recipientProfileId = isPractitioner || isAdmin
      ? clientProfile?.id
      : practitionerProfile?.id;

    if (!recipientProfileId) {
      return NextResponse.json(
        { error: "Recipient user profile not found for this appointment." },
        { status: 400 },
      );
    }

    const senderName = isPractitioner || isAdmin
      ? `Dr. ${practitionerProfile?.first_name ?? "Practitioner"} ${practitionerProfile?.last_name ?? ""}`.trim()
      : `${clientProfile?.first_name ?? "Client"} ${clientProfile?.last_name ?? ""}`.trim();

    const title = isPractitioner || isAdmin
      ? "Practitioner Joined Telehealth Session"
      : "Client Joined Telehealth Session";

    const link = isPractitioner || isAdmin
      ? `/portal/appointments/${appointmentId}/call`
      : `/dashboard/appointment/${appointmentId}/call`;

    const message = `${senderName} has entered the consultation room for your appointment.`;

    // 1. Check if an unread join notification for this appointment already exists for the recipient
    const { data: existing, error: checkError } = await supabase
      .from("notification")
      .select("id")
      .eq("user_id", recipientProfileId)
      .eq("notification_type", "APPOINTMENT")
      .eq("is_read", false)
      .ilike("title", "%Joined Telehealth Session%")
      .limit(1);

    if (checkError) {
      console.warn("Could not check existing notifications:", checkError.message);
    } else if (existing && existing.length > 0) {
      // Unread notification already active for this recipient; skip duplicate insertion
      return NextResponse.json({ success: true, duplicateSkipped: true });
    }

    // 2. Dispatch the notification (try with authenticated server client, fallback to admin client to bypass RLS)
    const payload: Record<string, unknown> = {
      user_id: recipientProfileId,
      title,
      message: `${message} (${appointmentId})`,
      notification_type: "APPOINTMENT",
      link,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let { error: insertError } = await supabase.from("notification").insert(payload);

    // If 'link' column is missing in schema, retry without 'link'
    if (insertError && insertError.code === "42703" && "link" in payload) {
      delete payload.link;
      const retry = await supabase.from("notification").insert(payload);
      insertError = retry.error;
    }

    // If insert failed due to RLS, execute with createAdminClient
    if (insertError) {
      console.warn("Server client insert failed, attempting with admin client:", insertError.message);
      try {
        const adminClient = createAdminClient();
        const { error: adminError } = await adminClient.from("notification").insert(payload);
        if (adminError) {
          console.error("Admin client failed to insert notification:", adminError);
          return NextResponse.json({ error: adminError.message }, { status: 500 });
        }
      } catch (adminErr) {
        console.error("Exception invoking adminClient for notification:", adminErr);
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Unexpected error in notify-join route:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 },
    );
  }
}
