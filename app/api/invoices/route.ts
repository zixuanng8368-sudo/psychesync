import { NextRequest, NextResponse } from "next/server";
import { createInvoice } from "@/data-mutate/billing";
import { getClientUnbilledAppointments } from "@/data-access/billing";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await createInvoice(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to create invoice." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data: result.data });
  } catch (err: unknown) {
    console.error("API error in POST /api/invoices:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const clientId = searchParams.get("clientId");

    if (!clientId) {
      return NextResponse.json(
        { error: "clientId query parameter is required." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const [appointments, { data: services }] = await Promise.all([
      getClientUnbilledAppointments(clientId),
      supabase
        .from("service")
        .select("id, service_name, service_code, price")
        .eq("is_active", true)
        .order("service_name"),
    ]);

    return NextResponse.json({
      success: true,
      data: appointments,
      services: services || [],
    });
  } catch (err: unknown) {
    console.error("API error in GET /api/invoices:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error." },
      { status: 500 }
    );
  }
}
