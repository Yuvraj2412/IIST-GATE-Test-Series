const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://igts.dhanakiist.org").replace(/\/$/, "");

export const dynamic = "force-static";

// Served at /robots.txt
export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/dashboard",
          "/registered-tests",
          "/addQuestion",
          "/editQuestion",
          "/deleteQuestion",
          "/previewQuestion",
          "/reset-password",
          "/tests/*/enroll",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
