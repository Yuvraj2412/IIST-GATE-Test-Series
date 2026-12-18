import { NextResponse } from "next/server";
import { getSupabaseAdmin, withIds } from "@/libs/supabase/admin";
import defaultFaqs from "@/data/defaultFaqs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: faqs, error } = await supabase
      .from("faqs")
      .select("*")
      .order("createdAt", { ascending: true });

    if (error) throw error;

    if (Array.isArray(faqs) && faqs.length > 0) {
      return NextResponse.json(withIds(faqs), { status: 200 });
    }

    // Auto-seed default IGTS GATE 2027 FAQs if the table is empty
    const seedRows = defaultFaqs.map((item) => ({
      question: item.question,
      answer: item.answer,
      category: item.category,
      createdByEmail: "system@igts.dhanakiist.org",
    }));

    const { data: seeded, error: seedErr } = await supabase
      .from("faqs")
      .upsert(seedRows, { onConflict: "question", ignoreDuplicates: true })
      .select("*");

    if (!seedErr && Array.isArray(seeded) && seeded.length > 0) {
      return NextResponse.json(withIds(seeded), { status: 200 });
    }

    // Fallback to static defaults if seeding failed for any reason
    const fallback = defaultFaqs.map((item, idx) => ({
      id: `default-${idx}`,
      _id: `default-${idx}`,
      ...item,
    }));
    return NextResponse.json(fallback, { status: 200 });
  } catch (error) {
    console.error("Error fetching FAQs:", error);
    const fallback = defaultFaqs.map((item, idx) => ({
      id: `default-${idx}`,
      _id: `default-${idx}`,
      ...item,
    }));
    return NextResponse.json(fallback, { status: 200 });
  }
}
