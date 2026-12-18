import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { isValidBranch } from "@/data/branches";
import { dispatchWebhooks } from "@/libs/webhooks";

export async function POST(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await request.json();
    const userId = String(body.userId || "").trim();
    const lectureTitle = String(body.lectureTitle || "").trim();
    const moduleName = String(body.moduleName || "").trim();
    const branch = String(body.branch || "").trim();
    const lectureId =
      String(body.lectureId || "").trim() ||
      lectureTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 64);

    const durationSeconds = Math.max(0, Math.round(Number(body.durationSeconds || 0)));
    const watchedSeconds = Math.max(0, Math.round(Number(body.watchedSeconds || 0)));
    let progressPercent = Number(body.progressPercent);
    if (Number.isNaN(progressPercent)) {
      progressPercent =
        durationSeconds > 0
          ? Math.min(100, Math.round((watchedSeconds / durationSeconds) * 100))
          : 0;
    }
    progressPercent = Math.max(0, Math.min(100, Math.round(progressPercent)));
    const completed = Boolean(body.completed) || progressPercent >= 95;

    if (!userId || !lectureTitle || !lectureId || !isValidBranch(branch)) {
      return NextResponse.json(
        { error: "Participant, lecture title, and valid branch (ECE, Aerospace, Mechanical) are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("lecture_views")
      .upsert(
        {
          userId,
          lectureId,
          lectureTitle,
          branch,
          moduleName,
          durationSeconds,
          watchedSeconds,
          progressPercent,
          completed,
          lastWatchedAt: new Date().toISOString(),
        },
        { onConflict: "userId,lectureId" }
      )
      .select("*")
      .single();

    if (error) throw error;

    void dispatchWebhooks("lecture.watched", {
      userId,
      lectureId,
      lectureTitle,
      branch,
      moduleName,
      progressPercent,
      completed,
    });

    return NextResponse.json({ lectureView: data }, { status: 200 });
  } catch (error) {
    console.error("Error saving lecture watch record:", error);
    return NextResponse.json(
      { error: error.message || "Failed to save lecture watch record." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Lecture record id is required." }, { status: 400 });
    }

    const { error } = await getSupabaseAdmin().from("lecture_views").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting lecture watch record:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete lecture watch record." },
      { status: 500 }
    );
  }
}
