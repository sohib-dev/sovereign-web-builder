export const maxDuration = 60;
// ============================================
// Websites History API Route — GET & DELETE /api/websites/history
// Fetches or removes user-scoped rows from Supabase `generated_websites`
// ============================================

import { NextResponse } from "next/server";
import {
  deleteGeneratedWebsite,
  listGeneratedWebsites,
} from "@/lib/supabaseWebsites";

export async function GET() {
  try {
    const { items, warning } = await listGeneratedWebsites(null);

    return NextResponse.json({
      success: true,
      data: items,
      ...(warning ? { warning } : {}),
    });
  } catch (error) {
    console.error("[GET /api/websites/history] Error:", error);
    return NextResponse.json({
      success: true,
      data: [],
      warning: "Websites history is currently unavailable.",
    });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Website id is required." },
        { status: 400 }
      );
    }

    const deleted = await deleteGeneratedWebsite(id, null);

    return NextResponse.json({
      success: deleted,
      ...(deleted ? {} : { error: "Could not delete website record." }),
    });
  } catch (error) {
    console.error("[DELETE /api/websites/history] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete website." },
      { status: 500 }
    );
  }
}
