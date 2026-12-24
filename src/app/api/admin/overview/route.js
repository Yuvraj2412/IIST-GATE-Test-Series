import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { getSupportEmail } from "@/libs/mail";
import { isFloatingPromoRow, serializePromoRow } from "@/libs/promos";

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
      reportsRes,
      lectureViews,
      rawWebhookRows,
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
        .select("id, user, amount, status, orderId, paymentId, test, razorpayResponse, updatedTime, createdAt")
        .order("createdAt", { ascending: false }),
      supabase
        .from("test_attempts")
        .select("id, userId, domainId, packId, testId, status, startTime, endTime")
        .order("startTime", { ascending: false }),
      safeSelect(
        supabase
          .from("reports")
          .select("attemptId, score, accuracy, gateRank"),
        "reports",
        missingTables
      ),
      safeSelect(
        supabase
          .from("lecture_views")
          .select("*")
          .order("lastWatchedAt", { ascending: false })
          .limit(300),
        "lecture_views",
        []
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

    const reportsByAttemptId = new Map((reportsRes || []).map((rep) => [rep.attemptId, rep]));

    const countUnlockedTestsForRegistrations = (userRegs) => {
      const packsByStream = new Map();
      for (const r of userRegs) {
        const [stream = "", pack = ""] = String(r.test || "").split(", ");
        if (!packsByStream.has(stream)) packsByStream.set(stream, new Set());
        const set = packsByStream.get(stream);
        if (pack.includes("Both")) {
          set.add("Pack 1");
          set.add("Pack 2");
        } else if (pack === "Pack 1" || pack === "Pack 2") {
          set.add(pack);
        }
      }
      let total = 0;
      for (const set of packsByStream.values()) {
        total += set.size * 3;
      }
      return total;
    };

    const participants = users.map((u) => {
      const userRegs = regsByUser.get(u.id) || [];
      const userAttempts = attemptsByUser.get(u.id) || [];
      const userLectures = lecturesByUser.get(u.id) || [];
      const completedLectures = userLectures.filter(
        (l) => l.completed || Number(l.progressPercent) >= 95
      ).length;
      const completedAttempts = userAttempts.filter((a) => a.status !== "attempting");
      const inProgressAttempts = userAttempts.filter((a) => a.status === "attempting");
      const totalUnlockedTests = countUnlockedTestsForRegistrations(userRegs);

      const completedTestsBreakdown = completedAttempts
        .map((a) => {
          const rep = reportsByAttemptId.get(a.id);
          const scoreTxt =
            rep && rep.score !== undefined && rep.score !== null
              ? ` [Score: ${Number(rep.score).toFixed(2)}]`
              : "";
          return `${a.domainId} · ${a.packId} · ${a.testId}${scoreTxt}`;
        })
        .join(" ; ");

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
        totalUnlockedTests,
        attemptsCount: userAttempts.length,
        completedAttemptsCount: completedAttempts.length,
        inProgressAttemptsCount: inProgressAttempts.length,
        completedTestsBreakdown,
        lecturesWatchedCount: userLectures.length,
        lecturesCompletedCount: completedLectures,
      };
    });

    const enrichedAttempts = attempts.map((a) => {
      const u = usersById.get(a.userId);
      const rep = reportsByAttemptId.get(a.id);
      return {
        id: a.id,
        userId: a.userId,
        candidateName: u?.name || u?.username || "Candidate",
        candidateEmail: u?.email || "",
        candidateBranch: u?.branch || a.domainId || "",
        domainId: a.domainId,
        packId: a.packId,
        testId: a.testId,
        status: a.status === "attempting" ? "In Progress" : "Completed",
        score: rep?.score ?? null,
        accuracy: rep?.accuracy ?? null,
        gateRank: rep?.gateRank || "",
        startTime: a.startTime,
        endTime: a.endTime,
      };
    });

    const enrichedPayments = payments.map((p) => {
      const u = usersById.get(p.user);
      return {
        id: p.id,
        candidateName: u?.name || u?.username || "Candidate",
        candidateEmail: u?.email || "",
        candidateMobile: u?.mobile ? String(u.mobile) : "",
        test: p.test || "",
        amount: Number(p.amount || 0),
        status: p.status || "",
        orderId: p.orderId || "",
        paymentId: p.paymentId || "",
        createdAt: p.createdAt,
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

    const webhooks = (rawWebhookRows || []).filter((row) => !isFloatingPromoRow(row));
    const merchPromos = (rawWebhookRows || [])
      .filter((row) => isFloatingPromoRow(row))
      .map(serializePromoRow)
      .filter(Boolean);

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
      .filter((p) => {
        if (p.status !== "created") return false;
        const meta = p.razorpayResponse || {};
        if (meta.subStatus === "rejected" || meta.subStatus === "failed") return false;
        return meta.gateway?.startsWith("tiqr") || String(p.orderId || "").startsWith("TQ-") || String(p.orderId || "").startsWith("TIQR-");
      })
      .map((p) => {
        const u = usersById.get(p.user);
        const subStatus = p.razorpayResponse?.subStatus || "tiqr_initiated";
        return {
          id: p.id,
          userId: p.user,
          candidateName: u?.name || u?.username || "Candidate",
          candidateEmail: u?.email || "",
          candidateMobile: u?.mobile ? String(u.mobile) : "",
          candidateBranch: u?.branch || "",
          test: p.test || "",
          amount: Number(p.amount || 0),
          status: subStatus,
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
      activeMerchPromos: merchPromos.filter((p) => p.enabled).length,
      supportQueriesCount: supportQueries.length,
      pendingTiqrClaimsCount: pendingTiqrClaims.filter((c) => c.status === "verification_pending")
        .length,
    };

    return NextResponse.json(
      {
        admin: { email: profile.email, name: profile.name, role: profile.role },
        stats,
        participants,
        attempts: enrichedAttempts,
        payments: enrichedPayments,
        pendingTiqrClaims,
        lectureViews: enrichedLectureViews,
        webhooks,
        merchPromos,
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
