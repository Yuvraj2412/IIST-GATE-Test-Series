import tests from "@/data/tests";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://igts.dhanakiist.org").replace(/\/$/, "");

export const dynamic = "force-static";

// Served at /sitemap.xml — submit this URL in Google Search Console.
export default function sitemap() {
  const lastModified = new Date();

  const staticRoutes = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/tests", changeFrequency: "weekly", priority: 0.9 },
    { path: "/about", changeFrequency: "monthly", priority: 0.7 },
    { path: "/faqs", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact-us", changeFrequency: "monthly", priority: 0.6 },
    { path: "/sign-up", changeFrequency: "yearly", priority: 0.5 },
    { path: "/sign-in", changeFrequency: "yearly", priority: 0.4 },
    { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms-of-use", changeFrequency: "yearly", priority: 0.3 },
  ].map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));

  const testRoutes = tests.map((test) => ({
    url: `${SITE_URL}/tests/${test.id}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...testRoutes];
}
