import { NextRequest, NextResponse } from "next/server";
import { getInvoiceById } from "@/data-access/billing";
import { generateInvoicePdf } from "@/lib/pdf-generator";
import { formatInvoiceNumber } from "@/type/billing";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const invoice = await getInvoiceById(id);

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    const pdfBuffer = await generateInvoicePdf(invoice);
    const fileName = `${formatInvoiceNumber(invoice.invoice_number, invoice.invoice_date)}.pdf`;

    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    });
  } catch (err: unknown) {
    console.error("API error downloading invoice PDF:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to compile invoice PDF." },
      { status: 500 }
    );
  }
}
