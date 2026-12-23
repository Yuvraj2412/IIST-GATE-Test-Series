import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { getSupportEmail } from "@/libs/mail";

export const dynamic = "force-dynamic";

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

async function safeSelect(queryPromise, tableName, missingTables) {
  const { data, error } = await queryPromise;
  if (error) {
    if (isMissingTableError(error)) {
      missingTables.push(tableName);
      return [];
    }
    throw error;
  }
  return Array.isArray(data) ? data : [];
}

export async function GET() {
  const { profile, response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const supabase = getSupabaseAdmin();
    const missingTables = [];

    const [
      usersRes,
      regsRes,
      paymentsRes,
      attemptsRes,
      lectureViews,
      webhooks,
      deliveries,
      supportQueries,
    ] = await Promise.all([
      supabase
        .from("users")
        .select("id, username, name, email, mobile, branch, college, role, createdAt")
        .order("createdAt", { ascending: false }),
      supabase
        .from("test_registrations")
        .select("id, userId, name, test, pid, oid, payment, registrationDate")
        .order("registrationDate", { ascending: false }),
      supabase
        .from("payments")
        .select("id, user, amount, status, orderId, paymentId, test, updatedTime, createdAt")
        .order("createdAt", { ascending: false }),
      supabase
        .from("test_attempts")
        .select("id, userId, domainId, packId, testId, status, startTime, endTime")
        .order("startTime", { ascending: false }),
      safeSelect(
        supabase
          .from("lecture_views")
          .select("*")
          .order("lastWatchedAt", { ascending: false })
          .limit(300),
        "lecture_views",
        missingTables
      ),
      safeSelect(
        supabase
          .from("webhook_endpoints")
          .select("*")
          .order("createdAt", { ascending: false }),
        "webhook_endpoints",
        missingTables
      ),
      safeSelect(
        supabase
          .from("webhook_deliveries")
          .select("*")
          .order("createdAt", { ascending: false })
          .limit(60),
        "webhook_deliveries",
        missingTables
      ),
      safeSelect(
        supabase
          .from("support_queries")
          .select("*")
          .order("createdAt", { ascending: false })
          .limit(50),
        "support_queries",
        missingTables
      ),
    ]);

    if (usersRes.error) throw usersRes.error;
    if (regsRes.error) throw regsRes.error;
    if (paymentsRes.error) throw paymentsRes.error;
    if (attemptsRes.error) throw attemptsRes.error;

    const users = usersRes.data || [];
    const registrations = regsRes.data || [];
    const payments = paymentsRes.data || [];
    const attempts = attemptsRes.data || [];

    const usersById = new Map(users.map((u) => [u.id, u]));
    const regsByUser = new Map();
    for (const r of registrations) {
      if (!regsByUser.has(r.userId)) regsByUser.set(r.userId, []);
      regsByUser.get(r.userId).push(r);
    }

    const paidByUser = new Map();
    let totalPaidRevenue = 0;
    for (const p of payments) {
      if (p.status === "paid") {
        const amt = Number(p.amount || 0);
        totalPaidRevenue += amt;
        paidByUser.set(p.user, (paidByUser.get(p.user) || 0) + amt);
      }
    }

    const attemptsByUser = new Map();
    for (const a of attempts) {
      if (!attemptsByUser.has(a.userId)) attemptsByUser.set(a.userId, []);
      attemptsByUser.get(a.userId).push(a);
    }

    const lecturesByUser = new Map();
    for (const lv of lectureViews) {
      if (!lecturesByUser.has(lv.userId)) lecturesByUser.set(lv.userId, []);
      lecturesByUser.get(lv.userId).push(lv);
    }

    const participants = users.map((u) => {
      const userRegs = regsByUser.get(u.id) || [];
      const userAttempts = attemptsByUser.get(u.id) || [];
      const userLectures = lecturesByUser.get(u.id) || [];
      const completedLectures = userLectures.filter((l) => l.completed || Number(l.progressPercent) >= 95).length;

      return {
        id: u.id,
        name: u.name || u.username || "Candidate",
        email: u.email,
        mobile: u.mobile ? String(u.mobile) : "",
        branch: u.branch || "Not Specified",
        college: u.college || "",
        role: u.role,
        createdAt: u.createdAt,
        enrolled: userRegs.length > 0,
        registrations: userRegs.map((r) => ({
          id: r.id,
          test: r.test,
          pid: r.pid,
          oid: r.oid,
          registrationDate: r.registrationDate,
        })),
        totalPaid: paidByUser.get(u.id) || 0,
        attemptsCount: userAttempts.length,
        completedAttemptsCount: userAttempts.filter((a) => a.status !== "attempting").length,
        lecturesWatchedCount: userLectures.length,
        lecturesCompletedCount: completedLectures,
      };
    });

    const enrichedLectureViews = lectureViews.map((lv) => {
      const u = usersById.get(lv.userId);
      return {
        ...lv,
        participantName: u?.name || u?.username || "Candidate",
        participantEmail: u?.email || "",
        participantBranch: u?.branch || lv.branch,
      };
    });

    const webhooksById = new Map(webhooks.map((w) => [w.id, w]));
    const enrichedDeliveries = deliveries.map((d) => {
      const ep = webhooksById.get(d.endpointId);
      return {
        ...d,
        endpointName: ep?.name || "Deleted endpoint",
        endpointTarget: ep?.target || "custom",
      };
    });

    const pendingTiqrClaims = payments
      .filter((p) => p.status === "verification_pending" || p.status === "tiqr_initiated")
      .map((p) => {
        const u = usersById.get(p.user);
        return {
          id: p.id,
          userId: p.user,
          candidateName: u?.name || u?.username || "Candidate",
          candidateEmail: u?.email || "",
          candidateMobile: u?.mobile ? String(u.mobile) : "",
          candidateBranch: u?.branch || "",
          test: p.test || "",
          amount: Number(p.amount || 0),
          status: p.status,
          orderId: p.orderId || "",
          tiqrReference: p.paymentId || "",
          updatedTime: p.updatedTime || p.createdAt,
          createdAt: p.createdAt,
        };
      });

    const stats = {
      totalUsers: users.length,
      enrolledParticipants: participants.filter((p) => p.enrolled).length,
      totalRegistrations: registrations.length,
      totalPaidRevenue,
      totalAttempts: attempts.length,
      totalLectureViews: lectureViews.length,
      activeWebhooks: webhooks.filter((w) => w.enabled).length,
      supportQueriesCount: supportQueries.length,
      pendingTiqrClaimsCount: pendingTiqrClaims.filter((c) => c.status === "verification_pending")
        .length,
    };

    return NextResponse.json(
      {
        admin: { email: profile.email, name: profile.name, role: profile.role },
        stats,
        participants,
        pendingTiqrClaims,
        lectureViews: enrichedLectureViews,
        webhooks,
        deliveries: enrichedDeliveries,
        supportQueries,
        supportInbox: getSupportEmail(),
        missingTables,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in GET /api/admin/overview:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load admin overview." },
      { status: 500 }
    );
  }
}
