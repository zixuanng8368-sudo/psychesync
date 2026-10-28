import { NextRequest, NextResponse } from "next/server";
import { getInvoiceById } from "@/data-access/billing";
import { createToyyibPayBill } from "@/lib/toyyibpay";
import { formatInvoiceNumber } from "@/type/billing";

export async function POST(req: NextRequest) {
  try {
    const { invoiceId } = await req.json();

    if (!invoiceId) {
      return NextResponse.json({ error: "invoiceId is required." }, { status: 400 });
    }

    const invoice = await getInvoiceById(invoiceId);
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    if (invoice.invoice_status === "PAID") {
      return NextResponse.json(
        { error: "This invoice has already been settled in full." },
        { status: 400 }
      );
    }

    if (invoice.invoice_status === "VOID") {
      return NextResponse.json(
        { error: "This invoice has been voided and cannot be paid." },
        { status: 400 }
      );
    }

    const clientName = invoice.client
      ? [invoice.client.first_name, invoice.client.middle_name, invoice.client.last_name]
          .filter(Boolean)
          .join(" ")
      : "Valued Client";

    let rawPhone = invoice.client?.phone_number?.trim();
    if (!rawPhone && invoice.client_id) {
      try {
        const { createClient } = await import("@/lib/supabase/server");
        const supabase = await createClient();
        const { data: cProfile } = await supabase
          .from("client_profile")
          .select("emergency_contact_phone")
          .eq("client_id", invoice.client_id)
          .maybeSingle();
        if (cProfile?.emergency_contact_phone) {
          rawPhone = cProfile.emergency_contact_phone.trim();
        }
      } catch (err) {
        console.warn("Could not query client_profile phone fallback:", err);
      }
    }

    const cleanPhone = rawPhone
      ? rawPhone.replace(/[^0-9+]/g, "")
      : "0123456789";

    const clientEmail =
      invoice.client?.email?.trim() || "billing@psychesync.clinic";

    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";

    const formattedInvoiceNo = formatInvoiceNumber(
      invoice.invoice_number,
      invoice.invoice_date
    );

    const billResult = await createToyyibPayBill({
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number,
      formattedInvoiceNumber: formattedInvoiceNo,
      amount: invoice.total_amount,
      clientName,
      clientEmail,
      clientPhone: cleanPhone,
      host,
    });

    if (!billResult.success || !billResult.checkoutUrl) {
      return NextResponse.json(
        { error: billResult.error || "Unable to initialize ToyyibPay checkout." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      checkoutUrl: billResult.checkoutUrl,
      billCode: billResult.billCode,
      formattedInvoiceNumber: formattedInvoiceNo,
    });
  } catch (err: unknown) {
    console.error("API error in ToyyibPay create-bill:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error." },
      { status: 500 }
    );
  }
}
