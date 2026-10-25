import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getActiveClinicServices } from "@/data-access/practitioner";
import {
  createPractitionerAccount,
  updatePractitionerProfile,
} from "@/data-mutate/practitioner";

/**
 * GET: Returns active clinic services for practitioner assignment dropdowns.
 */
export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const services = await getActiveClinicServices();
    return NextResponse.json({ success: true, services });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load services.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}

/**
 * POST: Registers a new mental health practitioner.
 */
export async function POST(request: NextRequest) {
  try {
    await requireRole(["ADMIN"]);
    const body = await request.json();

    const result = await createPractitionerAccount(body);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Practitioner created successfully.",
      data: result.data,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create practitioner.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}

/**
 * PUT: Updates an existing practitioner's credentials, personal details, and assigned services.
 */
export async function PUT(request: NextRequest) {
  try {
    await requireRole(["ADMIN"]);
    const body = await request.json();

    const result = await updatePractitionerProfile(body);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Practitioner updated successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update practitioner.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 },
    );
  }
}
