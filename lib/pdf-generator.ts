import PDFDocument from "pdfkit";
import { formatInvoiceNumber, InvoiceRecord } from "@/type/billing";

/**
 * Generates an official binary PDF buffer for a PsycheSync clinical invoice.
 */
export async function generateInvoicePdf(invoice: InvoiceRecord): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 40,
        info: {
          Title: `Invoice ${formatInvoiceNumber(invoice.invoice_number, invoice.invoice_date)}`,
          Author: "PsycheSync Mental Health Clinic",
          Subject: "Clinical Consultation Invoice & Receipt",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      const primaryColor = "#0f766e"; // Teal 700
      const textColor = "#1f2937"; // Gray 800
      const mutedColor = "#6b7280"; // Gray 500
      const borderColor = "#e5e7eb"; // Gray 200

      // 1. Clinic Header
      doc.rect(40, 40, 515, 6).fill(primaryColor);

      doc.y = 56;
      doc
        .fillColor(primaryColor)
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("PSYCHESYNC", 40, 56)
        .fontSize(10)
        .font("Helvetica")
        .fillColor(mutedColor)
        .text("Mental Health & Counselling Clinic", 40, 80)
        .text("Level 4, Healthcare Tower, Cyberjaya, Malaysia", 40, 93)
        .text("contact@psychesync.clinic | +60 (3) 8900 1234", 40, 106);

      // Invoice Top-Right Meta
      const formattedInvoiceNumber = formatInvoiceNumber(
        invoice.invoice_number,
        invoice.invoice_date
      );

      doc
        .fillColor(textColor)
        .fontSize(18)
        .font("Helvetica-Bold")
        .text("INVOICE", 360, 56, { align: "right", width: 195 })
        .fontSize(10)
        .font("Helvetica-Bold")
        .fillColor(primaryColor)
        .text(formattedInvoiceNumber, 360, 78, { align: "right", width: 195 })
        .font("Helvetica")
        .fillColor(mutedColor)
        .text(`Date: ${invoice.invoice_date}`, 360, 93, { align: "right", width: 195 })
        .text(`Status: ${invoice.invoice_status}`, 360, 106, { align: "right", width: 195 });

      // Horizontal Divider
      doc
        .strokeColor(borderColor)
        .lineWidth(1)
        .moveTo(40, 128)
        .lineTo(555, 128)
        .stroke();

      // 2. Bill To & Payment Status Banner
      doc.y = 140;
      doc
        .fontSize(9)
        .font("Helvetica-Bold")
        .fillColor(mutedColor)
        .text("BILLED TO:", 40, 140);

      const clientName = invoice.client
        ? [invoice.client.first_name, invoice.client.middle_name, invoice.client.last_name]
            .filter(Boolean)
            .join(" ")
        : "Walk-In Client";

      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor(textColor)
        .text(clientName, 40, 154)
        .font("Helvetica")
        .fontSize(9)
        .fillColor(mutedColor)
        .text(invoice.client?.email || "No email registered", 40, 168)
        .text(invoice.client?.phone_number || "No contact number", 40, 180);

      // Payment Method Box
      doc.roundedRect(360, 140, 195, 48, 4).fillAndStroke("#f9fafb", borderColor);
      doc
        .fontSize(8)
        .font("Helvetica-Bold")
        .fillColor(mutedColor)
        .text("PAYMENT METHOD:", 372, 148)
        .fontSize(9)
        .font("Helvetica-Bold")
        .fillColor(textColor)
        .text(invoice.invoice_status === "PAID" ? "Settled in Full" : "Online Banking FPX / Card", 372, 160)
        .fontSize(8)
        .font("Helvetica")
        .fillColor(mutedColor)
        .text("PsycheSync Healthcare Services", 372, 174);

      // 3. Line Items Table
      const tableTop = 205;
      doc.rect(40, tableTop, 515, 24).fill("#f3f4f6");

      doc
        .fontSize(9)
        .font("Helvetica-Bold")
        .fillColor(textColor)
        .text("ITEM & DESCRIPTION", 48, tableTop + 7)
        .text("QTY", 370, tableTop + 7, { width: 35, align: "center" })
        .text("RATE (MYR)", 415, tableTop + 7, { width: 65, align: "right" })
        .text("AMOUNT (MYR)", 485, tableTop + 7, { width: 65, align: "right" });

      let currentY = tableTop + 24;

      for (const item of invoice.items) {
        doc.rect(40, currentY, 515, 26).fillAndStroke("#ffffff", borderColor);

        doc
          .fontSize(9)
          .font("Helvetica")
          .fillColor(textColor)
          .text(item.description, 48, currentY + 8, { width: 310 })
          .text(item.quantity.toString(), 370, currentY + 8, { width: 35, align: "center" })
          .text(item.unit_price.toFixed(2), 415, currentY + 8, { width: 65, align: "right" })
          .font("Helvetica-Bold")
          .text(item.line_total.toFixed(2), 485, currentY + 8, { width: 65, align: "right" });

        currentY += 26;
      }

      // 4. Financial Totals Section
      currentY += 15;
      const totalsX = 360;
      const totalsW = 195;

      // Subtotal
      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor(mutedColor)
        .text("Subtotal:", totalsX, currentY)
        .font("Helvetica-Bold")
        .fillColor(textColor)
        .text(`MYR ${invoice.subtotal.toFixed(2)}`, totalsX, currentY, { align: "right", width: totalsW });

      // Discount
      if (invoice.discount_amount > 0) {
        currentY += 16;
        doc
          .fontSize(9)
          .font("Helvetica")
          .fillColor(mutedColor)
          .text("Discount:", totalsX, currentY)
          .font("Helvetica-Bold")
          .fillColor("#dc2626")
          .text(`- MYR ${invoice.discount_amount.toFixed(2)}`, totalsX, currentY, { align: "right", width: totalsW });
      }

      // Tax (0% Exempt)
      currentY += 16;
      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor(mutedColor)
        .text("Tax / SST (0% Exempt):", totalsX, currentY)
        .font("Helvetica")
        .fillColor(textColor)
        .text("MYR 0.00", totalsX, currentY, { align: "right", width: totalsW });

      // Total Box
      currentY += 20;
      doc.rect(totalsX, currentY, totalsW, 30).fill(primaryColor);
      doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .fillColor("#ffffff")
        .text("TOTAL DUE:", totalsX + 10, currentY + 9)
        .fontSize(12)
        .text(`MYR ${invoice.total_amount.toFixed(2)}`, totalsX, currentY + 8, { align: "right", width: totalsW - 10 });

      currentY += 45;

      // 5. Payment Receipts Record (if paid)
      if (invoice.invoice_status === "PAID" && invoice.payments.length > 0) {
        doc
          .roundedRect(40, currentY, 515, 45, 4)
          .fillAndStroke("#ecfdf5", "#a7f3d0");

        const firstPay = invoice.payments[0];
        doc
          .fillColor("#047857")
          .fontSize(9)
          .font("Helvetica-Bold")
          .text("PAYMENT CONFIRMATION & RECEIPT", 50, currentY + 10)
          .fontSize(8)
          .font("Helvetica")
          .fillColor("#065f46")
          .text(
            `Settled in full: MYR ${firstPay.amount_paid.toFixed(2)} via ${firstPay.payment_method.replace(/_/g, " ")} | Ref: ${firstPay.transaction_reference} | Date: ${firstPay.created_at.slice(0, 10)}`,
            50,
            currentY + 24
          );

        currentY += 55;
      }

      // 6. Footer Disclaimers
      const footerY = 750;
      doc
        .strokeColor(borderColor)
        .lineWidth(1)
        .moveTo(40, footerY)
        .lineTo(555, footerY)
        .stroke();

      doc
        .fontSize(7.5)
        .font("Helvetica")
        .fillColor(mutedColor)
        .text(
          "Clinical psychological, psychotherapy, and mental health counselling services are tax exempt in Malaysia.",
          40,
          footerY + 8,
          { align: "center", width: 515 }
        )
        .text(
          `Official electronic invoice generated by PsycheSync Platform for ${clientName}. For inquiries, contact billing@psychesync.clinic.`,
          40,
          footerY + 20,
          { align: "center", width: 515 }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
