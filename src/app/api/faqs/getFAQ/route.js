import { NextResponse } from "next/server";
import { getSupabaseAdmin, withIds } from "@/libs/supabase/admin";
import { getCachedFaqs, setCachedFaqs } from "@/libs/faqCache";
import defaultFaqs from "@/data/defaultFaqs";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
};

export async function GET() {
  const cached = getCachedFaqs();
  if (cached) {
    return NextResponse.json(cached, { status: 200, headers: CACHE_HEADERS });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: faqs, error } = await supabase
      .from("faqs")
      .select("id, question, answer, category, createdAt")
      .order("createdAt", { ascending: true });

    if (error) throw error;

    if (Array.isArray(faqs) && faqs.length > 0) {
      const formatted = withIds(faqs);
      setCachedFaqs(formatted);
      return NextResponse.json(formatted, { status: 200, headers: CACHE_HEADERS });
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
      .select("id, question, answer, category, createdAt");

    if (!seedErr && Array.isArray(seeded) && seeded.length > 0) {
      const formatted = withIds(seeded);
      setCachedFaqs(formatted);
      return NextResponse.json(formatted, { status: 200, headers: CACHE_HEADERS });
    }

    const fallback = defaultFaqs.map((item, idx) => ({
      id: `default-${idx}`,
      _id: `default-${idx}`,
      ...item,
    }));
    return NextResponse.json(fallback, { status: 200, headers: CACHE_HEADERS });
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
