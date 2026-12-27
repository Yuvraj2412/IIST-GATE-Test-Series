import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const SESSION_CACHE_KEY = "igts_cached_user_v1";
const SESSION_CACHE_MAX_AGE_MS = 10 * 60 * 1000;

let inflightPromise = null;
let inflightAt = 0;

export function readCachedUserSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed?.uid ||
      !parsed?.payload?.user ||
      Date.now() - Number(parsed.savedAt || 0) > SESSION_CACHE_MAX_AGE_MS
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedUserSession(uid, payload) {
  if (typeof window === "undefined" || !uid || !payload?.user) return;
  try {
    sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({ uid, payload, savedAt: Date.now() })
    );
  } catch {}
}

export function clearCachedUserSession() {
  inflightPromise = null;
  inflightAt = 0;
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SESSION_CACHE_KEY);
  } catch {}
}

/**
 * Deduplicated `/api/getUser` fetcher shared by RootLayout and route pages so
 * simultaneous mounts share a single network round-trip. Pass `{ force: true }`
 * after profile updates or payment unlocks to bypass any in-flight request.
 */
export async function fetchCurrentUserDeduped({ uid = null, force = false } = {}) {
  if (!force && inflightPromise && Date.now() - inflightAt < 5000) {
    return inflightPromise;
  }

  inflightAt = Date.now();
  const request = (async () => {
    const res = await fetch("/api/getUser", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(uid ? { userId: uid } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.msg || "Failed to fetch user");
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    const resolvedUid = uid || data?.user?.userId || null;
    if (data?.user && resolvedUid) {
      writeCachedUserSession(resolvedUid, data);
    }
    return data;
  })();

  inflightPromise = request;
  try {
    return await request;
  } finally {
    if (inflightPromise === request) {
      inflightPromise = null;
    }
  }
}

export const fetchUserDetails = createAsyncThunk(
  "auth/fetchUserDetails",
  async (arg, { rejectWithValue }) => {
    const uid = typeof arg === "object" && arg !== null ? arg.uid : arg;
    const force = typeof arg === "object" && arg !== null ? Boolean(arg.force) : false;
    try {
      return await fetchCurrentUserDeduped({ uid, force });
    } catch (error) {
      return rejectWithValue(error.payload || { msg: error.message });
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    uid: null,
    userDetails: null,
    loading: false,
    error: null,
  },
  reducers: {
    setUID: (state, action) => {
      state.uid = action.payload;
    },
    hydrateCachedAuth: (state, action) => {
      const { uid, payload } = action.payload || {};
      if (uid && !state.uid) state.uid = uid;
      if (payload?.user && !state.userDetails) {
        state.userDetails = payload;
      }
    },
    setUserDetailsPayload: (state, action) => {
      state.userDetails = action.payload;
      state.loading = false;
      state.error = null;
    },
    clearAuth: (state) => {
      state.uid = null;
      state.userDetails = null;
      state.loading = false;
      state.error = null;
      clearCachedUserSession();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.userDetails = action.payload;
      })
      .addCase(fetchUserDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setUID, hydrateCachedAuth, setUserDetailsPayload, clearAuth } =
  authSlice.actions;

export default authSlice.reducer;
