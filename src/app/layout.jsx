"use client";
import "./globals.css";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { Provider, useDispatch } from "react-redux";
import {
  setUID,
  hydrateCachedAuth,
  fetchUserDetails,
  readCachedUserSession,
  clearAuth,
} from "@/libs/features/auth/authSlice";
import store from "@/libs/store";
import { getAuth, onAuthStateChanged } from "@/libs/supabase/authClient";
import { useEffect } from "react";
import { AppProgressBar as ProgressBar } from "next-nprogress-bar";
import { ThemeProvider } from "@/components/ThemeProvider";
import FloatingPromoPopup from "@/components/FloatingPromoPopup";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('igts-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <Provider store={store}>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} font-sans antialiased custom-scrollbar`}
      >
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        </head>
        <body className="font-sans antialiased overflow-x-hidden">
          <ThemeProvider>
            <ProgressBar
              height="3px"
              color="#0f4c81"
              options={{ showSpinner: false }}
              shallowRouting
            />
            <LoadAuth />
            <Toaster
              toastOptions={{
                style: {
                  fontFamily: "var(--font-sans), system-ui, sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                },
              }}
            />
            {children}
            <FloatingPromoPopup />
          </ThemeProvider>
          <Analytics />
          <SpeedInsights />
        </body>
      </html>
    </Provider>
  );
}

function LoadAuth() {
  const dispatch = useDispatch();

  useEffect(() => {
    const cached = readCachedUserSession();
    if (cached) {
      dispatch(hydrateCachedAuth(cached));
    }

    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        dispatch(setUID(user.uid));
        dispatch(fetchUserDetails(user.uid));
      } else {
        dispatch(clearAuth());
      }
    });

    return () => unsubscribe();
  }, [dispatch]);

  return null;
}
