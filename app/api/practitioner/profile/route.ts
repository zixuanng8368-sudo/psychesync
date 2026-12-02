import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { updateMyPractitionerProfile } from "@/data-mutate/practitioner";
import z from "zod";

const updateSchema = z.object({
  qualification: z.string().max(200).optional(),
  specialization: z.string().max(200).optional(),
  license_number: z.string().max(100).optional(),
  bio: z.string().max(2000).optional(),
});

/**
 * PATCH: Updates the authenticated practitioner's own clinical credentials and bio.
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireRole(["PRACTITIONER"]);
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid input.",
        },
        { status: 400 },
      );
    }

    const result = await updateMyPractitionerProfile(parsed.data);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Clinical credentials updated successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update clinical credentials.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}
