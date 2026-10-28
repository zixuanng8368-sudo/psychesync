import { NextRequest, NextResponse } from "next/server";
import { getInvoiceById } from "@/data-access/billing";
import { generateInvoicePdf } from "@/lib/pdf-generator";
import { formatInvoiceNumber } from "@/type/billing";

export async function GET(
  req: NextRequest,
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

    const isDownload =
      req.nextUrl.searchParams.get("download") === "1" ||
      req.nextUrl.searchParams.get("download") === "true";

    const dispositionType = isDownload ? "attachment" : "inline";

    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${dispositionType}; filename="${fileName}"`,
        "Content-Length": pdfBuffer.length.toString(),
        "Cache-Control": "private, max-age=60",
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
