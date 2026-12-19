import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { sendMail, getSupportEmail } from "@/libs/mail";
import { resetPasswordEmail } from "@/components/resetPasswordEmail";
import { normalizeEmail } from "@/libs/supabase/signupOtpToken";

export async function POST(request) {
  try {
    const { email } = await request.json();
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: userProfile, error: profErr } = await supabase
      .from("users")
      .select("id, email, name")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (profErr) throw profErr;

    if (!userProfile) {
      return NextResponse.json(
        { error: "No registered IGTS account found with this email." },
        { status: 404 }
      );
    }

    const reqOrigin = new URL(request.url).origin;
    const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || reqOrigin).replace(/\/$/, "");
    const redirectTo = `${siteOrigin}/auth/callback?next=%2Freset-password`;

    const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: normalizedEmail,
      options: { redirectTo },
    });

    if (linkErr) {
      console.error("Failed to generate recovery link:", linkErr);
      return NextResponse.json(
        { error: linkErr.message || "Could not generate password reset link." },
        { status: 500 }
      );
    }

    const hashedToken = linkData?.properties?.hashed_token;
    const resetUrl = hashedToken
      ? `${siteOrigin}/auth/callback?token_hash=${encodeURIComponent(hashedToken)}&type=recovery&next=%2Freset-password`
      : linkData?.properties?.action_link;

    if (!resetUrl) {
      return NextResponse.json(
        { error: "Failed to build password reset link." },
        { status: 500 }
      );
    }

    const supportEmail = getSupportEmail();
    await sendMail({
      to: normalizedEmail,
      name: userProfile.name || "Candidate",
      replyTo: supportEmail,
      subject: "IGTS Dhanak 2027 · Reset Your Password",
      body: resetPasswordEmail(resetUrl, supportEmail),
    });

    return NextResponse.json({
      success: true,
      message: "Password reset email sent from IGTS support.",
    });
  } catch (error) {
    console.error("Error in custom password reset:", error);
    return NextResponse.json(
      { error: "Failed to send password reset email. Please try again." },
      { status: 500 }
    );
  }
}
