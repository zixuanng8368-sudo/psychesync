import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  markConversationAsRead,
  sendMessage,
  toggleConversationStatus,
} from "@/data-mutate/inbox";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER"]);
    const { id } = await context.params;
    const body = await req.json();

    const result = await sendMessage({
      conversationId: id,
      messageText: body.messageText ?? "",
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true, message: result.message });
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    if (body.action === "read") {
      await requireRole(["CLIENT", "PRACTITIONER"]);
      const result = await markConversationAsRead(id);
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 },
        );
      }
      return NextResponse.json({ success: true });
    }

    await requireRole(["PRACTITIONER"]);
    const result = await toggleConversationStatus({
      conversationId: id,
      status: body.status,
    });
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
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
