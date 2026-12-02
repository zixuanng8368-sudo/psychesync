import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getOrCreateConversation } from "@/data-mutate/inbox";

export async function POST(req: NextRequest) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER"]);
    const body = await req.json();
    const result = await getOrCreateConversation(body);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      conversationId: result.conversationId,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Internal server error.",
      },
      { status: 500 },
    );
  }
}
