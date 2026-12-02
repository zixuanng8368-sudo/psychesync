import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createComment, deleteComment } from "@/data-mutate/comment";

export async function POST(req: NextRequest) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const body = await req.json();
    const result = await createComment(body);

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

export async function DELETE(req: NextRequest) {
  try {
    await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
    const body = await req.json();
    const result = await deleteComment(body.commentId);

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
