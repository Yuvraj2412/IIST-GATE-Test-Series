const CACHE_TTL_MS = 60 * 1000;
let faqCache = { data: null, expiresAt: 0 };

export function getCachedFaqs() {
  if (faqCache.data && Date.now() < faqCache.expiresAt) {
    return faqCache.data;
  }
  return null;
}

export function setCachedFaqs(data) {
  faqCache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
}

export function clearFaqCache() {
  faqCache = { data: null, expiresAt: 0 };
}
