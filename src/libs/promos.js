import crypto from "crypto";
import { getSupabaseAdmin } from "@/libs/supabase/admin";

export const FLOATING_PROMO_MARKER = "__floating_promo__";
export const PROMO_STORAGE_BUCKET = "igts-promos";

export function isFloatingPromoRow(row) {
  return Array.isArray(row?.events) && row.events.includes(FLOATING_PROMO_MARKER);
}

export function parsePromoMeta(secretStr) {
  if (!secretStr || typeof secretStr !== "string") return {};
  try {
    const parsed = JSON.parse(secretStr);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function serializePromoRow(row) {
  if (!row) return null;
  const meta = parsePromoMeta(row.secret);
  return {
    id: row.id,
    title: row.name || "Official DHANAK 2027 Merch",
    category: row.target === "dhanak_website" ? "dhanak_website" : "dhanak_merch",
    ctaUrl: row.url || "https://dhanakiist.org",
    enabled: Boolean(row.enabled),
    badge: meta.badge || "OFFICIAL MERCH · DHANAK 2027",
    description:
      meta.description ||
      "Check out official DHANAK 2027 hoodies, tees, and campus edition drops before pre-orders close.",
    priceTag: meta.priceTag || "",
    originalPrice: meta.originalPrice || "",
    imageUrl: meta.imageUrl || "/images/dhanak-logo.jpg",
    ctaText: meta.ctaText || "Explore Merch ↗",
    pillLabel: meta.pillLabel || "DHANAK 2027 Merch",
    accent: meta.accent || "amber",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function buildPromoRowPayload(input, existingMeta = {}) {
  const title = String(input.title ?? "").trim() || "Official DHANAK 2027 Merch";
  const ctaUrl = String(input.ctaUrl ?? "https://dhanakiist.org").trim() || "https://dhanakiist.org";
  const category =
    input.category === "dhanak_website" ? "dhanak_website" : "dhanak_merch";
  const enabled = input.enabled !== undefined ? Boolean(input.enabled) : true;

  const meta = {
    badge:
      String(input.badge ?? existingMeta.badge ?? "OFFICIAL MERCH · DHANAK 2027")
        .trim()
        .slice(0, 60) || "OFFICIAL MERCH · DHANAK 2027",
    description: String(input.description ?? existingMeta.description ?? "")
      .trim()
      .slice(0, 260),
    priceTag: String(input.priceTag ?? existingMeta.priceTag ?? "")
      .trim()
      .slice(0, 32),
    originalPrice: String(input.originalPrice ?? existingMeta.originalPrice ?? "")
      .trim()
      .slice(0, 32),
    imageUrl:
      String(input.imageUrl ?? existingMeta.imageUrl ?? "/images/dhanak-logo.jpg").trim() ||
      "/images/dhanak-logo.jpg",
    ctaText:
      String(input.ctaText ?? existingMeta.ctaText ?? "Explore Merch ↗")
        .trim()
        .slice(0, 40) || "Explore Merch ↗",
    pillLabel:
      String(input.pillLabel ?? existingMeta.pillLabel ?? "DHANAK 2027 Merch")
        .trim()
        .slice(0, 40) || "DHANAK 2027 Merch",
    accent: ["amber", "sky", "emerald", "rose"].includes(input.accent)
      ? input.accent
      : existingMeta.accent || "amber",
  };

  return {
    name: title.slice(0, 100),
    target: category,
    url: ctaUrl,
    secret: JSON.stringify(meta),
    events: [FLOATING_PROMO_MARKER],
    enabled,
  };
}

export async function ensurePromoBucket() {
  const supabase = getSupabaseAdmin();
  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = Array.isArray(buckets) && buckets.some((b) => b.name === PROMO_STORAGE_BUCKET);
  if (!exists) {
    await supabase.storage.createBucket(PROMO_STORAGE_BUCKET, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
    });
  }
}

export async function uploadPromoImageDataUrl(dataUrl, originalName = "merch.jpg") {
  const match = String(dataUrl || "").match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid image file format. Please upload a PNG, JPG, or WEBP image.");
  }
  const mimeType = match[1].toLowerCase();
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, "base64");
  if (buffer.byteLength > 4.5 * 1024 * 1024) {
    throw new Error("Image must be under 4.5 MB.");
  }

  const extMap = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  const ext = extMap[mimeType] || String(originalName).split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `merch/${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${ext}`;

  await ensurePromoBucket();
  const supabase = getSupabaseAdmin();
  const { error: upErr } = await supabase.storage
    .from(PROMO_STORAGE_BUCKET)
    .upload(filePath, buffer, {
      contentType: mimeType,
      upsert: true,
      cacheControl: "3600",
    });

  if (upErr) throw upErr;

  const { data: pub } = supabase.storage.from(PROMO_STORAGE_BUCKET).getPublicUrl(filePath);
  return pub?.publicUrl || "";
}
