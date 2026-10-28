import { NextRequest, NextResponse } from "next/server";
import { createInvoice } from "@/data-mutate/billing";
import { getClientUnbilledAppointments } from "@/data-access/billing";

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

    const appointments = await getClientUnbilledAppointments(clientId);
    return NextResponse.json({ success: true, data: appointments });
  } catch (err: unknown) {
    console.error("API error in GET /api/invoices:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error." },
      { status: 500 }
    );
  }
}
