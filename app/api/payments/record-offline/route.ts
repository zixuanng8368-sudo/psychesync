import { NextRequest, NextResponse } from "next/server";
import { recordOfflinePayment } from "@/data-mutate/billing";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await recordOfflinePayment(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to record payment." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("API error in record-offline payment:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error." },
      { status: 500 }
    );
  }
}
