// Official TiQr Events ticketing configuration for IGTS GATE 2027 (Dhanak 2027, IIST)

export const TIQR_SHORT_URL = "https://tiqr.link/r/fLT57idzuXRcJhBnMMYv";
export const TIQR_EVENT_SLUG = "iist-gate-test-series-igts-dhanak-2027-2308";
export const TIQR_EVENT_ID = 2308;
export const TIQR_EVENT_URL = `https://tiqr.events/e/${TIQR_EVENT_SLUG}/`;

export const TIQR_TICKETS = {
  "Pack 1": {
    ticketId: 3643,
    name: "Pack 1 (3 Full-Length GATE Mocks)",
    amountInRupees: 120,
    dataParam: "eyJ0aWNrZXQtMzY0MyI6eyJxdWFudGl0eSI6MX19",
  },
  "Pack 2": {
    ticketId: 3644,
    name: "Pack 2 (3 Full-Length GATE Mocks)",
    amountInRupees: 120,
    dataParam: "eyJ0aWNrZXQtMzY0NCI6eyJxdWFudGl0eSI6MX19",
  },
  "Both Packs": {
    ticketId: 3645,
    name: "Combo Pack: Pack 1 + Pack 2 (All 6 GATE Mocks)",
    amountInRupees: 200,
    dataParam: "eyJ0aWNrZXQtMzY0NSI6eyJxdWFudGl0eSI6MX19",
  },
  "Pack 1 + Pack 2 (Both)": {
    ticketId: 3645,
    name: "Combo Pack: Pack 1 + Pack 2 (All 6 GATE Mocks)",
    amountInRupees: 200,
    dataParam: "eyJ0aWNrZXQtMzY0NSI6eyJxdWFudGl0eSI6MX19",
  },
};

export const BRANCH_CODE_TO_TITLE = {
  ECE: "Electronics and Communication Engineering",
  Aerospace: "Aerospace Engineering",
  Mechanical: "Mechanical Engineering",
};

export function getTiqrTicketForPack(pack) {
  return TIQR_TICKETS[pack] || null;
}

/**
 * Returns the direct TiQr Events single-ticket checkout URL with quantity=1 preselected,
 * falling back to the short event link if the pack is unrecognized.
 */
export function getTiqrCheckoutUrl(pack) {
  const ticket = getTiqrTicketForPack(pack);
  if (!ticket) return TIQR_SHORT_URL;
  return `https://tiqr.events/e/${TIQR_EVENT_SLUG}/t/${ticket.ticketId}?data=${encodeURIComponent(
    ticket.dataParam
  )}`;
}

/**
 * Normalizes a TiQr ticket name or ID (from CSV exports or webhooks) into
 * the canonical IGTS pack string stored in `test_registrations.test`.
 */
export function parsePackFromTiqrTicket(rawTicket) {
  const val = String(rawTicket || "").trim().toLowerCase();
  if (!val) return null;
  if (val === "3645" || val.includes("combo") || (val.includes("pack 1") && val.includes("pack 2")) || val.includes("both")) {
    return "Pack 1 + Pack 2 (Both)";
  }
  if (val === "3643" || val.includes("pack 1")) {
    return "Pack 1";
  }
  if (val === "3644" || val.includes("pack 2")) {
    return "Pack 2";
  }
  return null;
}

/**
 * Resolves any branch label or code ("ECE", "AE", "Aerospace", "Mechanical", etc.)
 * into the canonical test series title used in `tests.js`.
 */
export function resolveCanonicalTestTitle(rawBranch) {
  const val = String(rawBranch || "").trim().toLowerCase();
  if (!val) return null;
  if (val.includes("ece") || val.includes("electronics") || val.includes("electrical") || val === "ec") {
    return "Electronics and Communication Engineering";
  }
  if (val.includes("aero") || val === "ae") {
    return "Aerospace Engineering";
  }
  if (val.includes("mech") || val === "me") {
    return "Mechanical Engineering";
  }
  return null;
}
