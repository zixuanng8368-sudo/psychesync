import { NextRequest, NextResponse } from "next/server";
import { voidInvoice } from "@/data-mutate/billing";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await voidInvoice(id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to void invoice." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("API error in voiding invoice:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error." },
      { status: 500 }
    );
  }
}
