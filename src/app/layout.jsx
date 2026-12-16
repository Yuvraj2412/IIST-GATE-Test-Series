"use client";
import "./globals.css";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { Provider, useDispatch } from "react-redux";
import { setUID, fetchUserDetails, clearAuth } from "@/libs/features/auth/authSlice";
import store from "@/libs/store";
import { getAuth, onAuthStateChanged } from "@/libs/supabase/authClient";
import { useEffect } from "react";
import { AppProgressBar as ProgressBar } from "next-nprogress-bar";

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

export default function RootLayout({ children }) {
  return (
    <Provider store={store}>
      <html
        lang="en"
        className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} font-sans antialiased custom-scrollbar`}
      >
        <body className="font-sans antialiased">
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
        </body>
      </html>
    </Provider>
  );
}

function LoadAuth() {
  const dispatch = useDispatch();

  useEffect(() => {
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
