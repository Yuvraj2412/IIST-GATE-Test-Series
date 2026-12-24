"use client";
import { useState } from "react";
import Image from "next/image";
import toast from "react-hot-toast";

const INITIAL_FORM = {
  id: "",
  title: "Official DHANAK 2027 Merch Is Live!",
  badge: "OFFICIAL MERCH · DHANAK 2027",
  description:
    "Grab limited-edition ISRO × DHANAK 2027 hoodies & oversized tees before pre-orders close.",
  priceTag: "From ₹399",
  originalPrice: "",
  imageUrl: "/images/dhanak-logo.jpg",
  ctaText: "Explore Merch Store ↗",
  ctaUrl: "https://dhanakiist.org",
  pillLabel: "DHANAK 2027 Merch",
  accent: "amber",
  category: "dhanak_merch",
  enabled: true,
};

export default function AdminMerchPromosManager({ promos = [], onChanged }) {
  const [showForm, setShowForm] = useState(promos.length === 0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const applyPreset = (type) => {
    setShowForm(true);
    if (type === "hoodie") {
      setForm({
        ...INITIAL_FORM,
        id: "",
        title: "DHANAK 2027 Official Hoodie & Merch Drop",
        badge: "LIMITED EDITION · DHANAK 2027",
        description:
          "Official ISRO × DHANAK 2027 'Ember from Ashes' hoodies and campus tees are now live on dhanakiist.org!",
        priceTag: "₹799",
        originalPrice: "₹999",
        imageUrl: "/images/dhanak-logo.jpg",
        ctaText: "Order Official Merch ↗",
        ctaUrl: "https://dhanakiist.org",
        pillLabel: "DHANAK 2027 Merch",
        accent: "amber",
        category: "dhanak_merch",
        enabled: true,
      });
    } else if (type === "fest") {
      setForm({
        ...INITIAL_FORM,
        id: "",
        title: "Explore DHANAK 2027 — IIST Cultural Fest",
        badge: "EMBER FROM ASHES · IIST",
        description:
          "Discover workshops, proshows, campus passes, and official festival merchandise at dhanakiist.org.",
        priceTag: "",
        originalPrice: "",
        imageUrl: "/images/dhanak-logo.jpg",
        ctaText: "Visit dhanakiist.org ↗",
        ctaUrl: "https://dhanakiist.org",
        pillLabel: "DHANAK 2027 Updates",
        accent: "sky",
        category: "dhanak_website",
        enabled: true,
      });
    }
  };

  const handleEdit = (promo) => {
    setForm({
      id: promo.id,
      title: promo.title || "",
      badge: promo.badge || "OFFICIAL MERCH · DHANAK 2027",
      description: promo.description || "",
      priceTag: promo.priceTag || "",
      originalPrice: promo.originalPrice || "",
      imageUrl: promo.imageUrl || "/images/dhanak-logo.jpg",
      ctaText: promo.ctaText || "Explore Merch ↗",
      ctaUrl: promo.ctaUrl || "https://dhanakiist.org",
      pillLabel: promo.pillLabel || "DHANAK 2027 Merch",
      accent: promo.accent || "amber",
      category: promo.category || "dhanak_merch",
      enabled: Boolean(promo.enabled),
    });
    setShowForm(true);
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      toast.error("Please select an image under 4.5 MB.");
      return;
    }

    setUploadingImage(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload-image",
          dataUrl,
          fileName: file.name,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Image upload failed.");
      setForm((prev) => ({ ...prev, imageUrl: json.imageUrl }));
      toast.success("Merch photo uploaded!");
    } catch (err) {
      toast.error(err.message || "Failed to upload merch photo.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.ctaUrl.trim()) {
      toast.error("Title and destination link are required.");
      return;
    }
    setSaving(true);
    try {
      const isEditing = Boolean(form.id);
      const res = await fetch("/api/admin/promos", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save floating merch popup.");
      toast.success(
        isEditing
          ? "Floating merch popup updated!"
          : "Floating merch popup published live on the website!"
      );
      setShowForm(false);
      setForm(INITIAL_FORM);
      if (onChanged) await onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (promo) => {
    setBusyId(promo.id);
    try {
      const res = await fetch("/api/admin/promos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: promo.id, enabled: !promo.enabled }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update status.");
      toast.success(promo.enabled ? "Floating popup paused." : "Floating popup is now LIVE!");
      if (onChanged) await onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/promos?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete floating popup.");
      toast.success("Floating popup deleted.");
      if (onChanged) await onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Floating DHANAK Merch &amp; Website Popup
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400">
              Publish a sleek floating card in the bottom-right corner of the website to remind
              visitors &amp; students about new DHANAK 2027 Merch drops (automatically hidden during
              live CBT mock exams).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset("hoodie")}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-slate-950 transition"
            >
              + Publish Merch Drop Popup
            </button>
            <button
              type="button"
              onClick={() => applyPreset("fest")}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0f4c81] hover:bg-[#0a3963] text-white transition"
            >
              + DHANAK Fest Reminder
            </button>
            {showForm && (
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setForm(INITIAL_FORM);
                }}
                className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700"
              >
                Close Editor
              </button>
            )}
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="pt-5 border-t border-slate-200 dark:border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Top Badge *</label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                    placeholder="OFFICIAL MERCH · DHANAK 2027"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Accent Color</label>
                  <select
                    value={form.accent}
                    onChange={(e) => setForm((p) => ({ ...p, accent: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                  >
                    <option value="amber">Dhanak Gold / Amber</option>
                    <option value="sky">IGTS Royal Blue</option>
                    <option value="emerald">Emerald Green</option>
                    <option value="rose">Crimson Rose</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Headline / Merch Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Official DHANAK 2027 Hoodie Is Live!"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Grab official ISRO × Dhanak 2027 hoodies & tees before pre-orders close."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Price Tag (Optional)</label>
                  <input
                    type="text"
                    value={form.priceTag}
                    onChange={(e) => setForm((p) => ({ ...p, priceTag: e.target.value }))}
                    placeholder="₹799 or From ₹399"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Original Price (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.originalPrice}
                    onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))}
                    placeholder="₹999"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Minimized Pill Text</label>
                  <input
                    type="text"
                    value={form.pillLabel}
                    onChange={(e) => setForm((p) => ({ ...p, pillLabel: e.target.value }))}
                    placeholder="DHANAK 2027 Merch"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Button Text *</label>
                  <input
                    type="text"
                    required
                    value={form.ctaText}
                    onChange={(e) => setForm((p) => ({ ...p, ctaText: e.target.value }))}
                    placeholder="Order Official Merch ↗"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Merch / TiQr / Website Link *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.ctaUrl}
                    onChange={(e) => setForm((p) => ({ ...p, ctaUrl: e.target.value }))}
                    placeholder="https://dhanakiist.org"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold">
                    Merch Photo (Upload from Device or Paste Image URL)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 cursor-pointer transition">
                    <span>{uploadingImage ? "Uploading..." : "↑ Upload Merch Image"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={uploadingImage}
                      onChange={handleImageFileSelect}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="/images/dhanak-logo.jpg or https://..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                    className="rounded border-slate-300"
                  />
                  <span>Show live on website immediately</span>
                </label>

                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : form.id
                    ? "Update Floating Popup"
                    : "Publish Floating Popup Live"}
                </button>
              </div>
            </div>

            {/* Live Visual Preview */}
            <div className="lg:col-span-5 rounded-2xl border border-dashed border-slate-300 dark:border-neutral-700 bg-slate-50/70 dark:bg-[#12141b] p-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Live Floating Window Preview
              </p>
              <div className="rounded-2xl border border-amber-300/80 dark:border-amber-500/40 bg-white dark:bg-[#101218] shadow-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    {form.badge || "OFFICIAL MERCH · DHANAK 2027"}
                  </span>
                  <span className="text-xs text-slate-400">✕</span>
                </div>

                <div className="flex items-start gap-3">
                  {form.imageUrl && (
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-slate-100 dark:bg-neutral-900 flex-shrink-0">
                      <Image
                        src={form.imageUrl}
                        alt={form.title || "Merch preview"}
                        fill
                        sizes="64px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                      {form.title || "Merch Headline"}
                    </p>
                    {form.description && (
                      <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
                        {form.description}
                      </p>
                    )}
                    {(form.priceTag || form.originalPrice) && (
                      <div className="flex items-baseline gap-2 pt-0.5">
                        {form.priceTag && (
                          <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                            {form.priceTag}
                          </span>
                        )}
                        {form.originalPrice && (
                          <span className="text-xs text-slate-400 line-through">
                            {form.originalPrice}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider text-center bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-slate-950">
                  {form.ctaText || "Explore Merch ↗"}
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Existing Published / Paused Floating Promos */}
        <div className="divide-y divide-slate-200 dark:divide-neutral-800 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
          {promos.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No floating merch popups published yet. Click{" "}
              <strong>&ldquo;+ Publish Merch Drop Popup&rdquo;</strong> above to float a merch
              reminder on the website!
            </div>
          ) : (
            promos.map((promo) => (
              <div
                key={promo.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {promo.imageUrl && (
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-slate-100 dark:bg-neutral-900 flex-shrink-0">
                      <Image
                        src={promo.imageUrl}
                        alt={promo.title}
                        fill
                        sizes="56px"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          promo.enabled
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300"
                        }`}
                      >
                        {promo.enabled ? "● Live on Website" : "Paused"}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        {promo.badge}
                      </span>
                      {promo.priceTag && (
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {promo.priceTag}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {promo.title}
                    </h3>
                    {promo.description && (
                      <p className="text-xs text-slate-500 dark:text-neutral-400 line-clamp-2">
                        {promo.description}
                      </p>
                    )}
                    <p className="text-[11px] font-mono text-sky-700 dark:text-sky-300 truncate">
                      {promo.ctaText} → {promo.ctaUrl}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(promo)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800"
                  >
                    ✎ Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === promo.id}
                    onClick={() => handleToggle(promo)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition disabled:opacity-60 ${
                      promo.enabled
                        ? "bg-amber-600 hover:bg-amber-700"
                        : "bg-emerald-600 hover:bg-emerald-700"
                    }`}
                  >
                    {promo.enabled ? "Pause" : "Make Live"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === promo.id}
                    onClick={() => handleDelete(promo.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
