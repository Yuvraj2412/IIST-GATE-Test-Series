"use client";
import Navbar from "@/components/Navbar.jsx";
import Footer from "@/components/Footer";
import Link from "next/link";
import { TIQR_SHORT_URL } from "@/data/tiqr";

export default function TermsOfUsePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <Navbar />

      <main className="flex-1 w-full pb-20">
        <section className="cosmicHeader text-white py-12 sm:py-14">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
            <div className="text-xs sm:text-sm flex items-center gap-2 text-slate-400">
              <Link href="/" className="hover:text-white transition">
                Home
              </Link>
              <span>/</span>
              <span className="text-slate-200 font-medium">Terms &amp; Refund Policy</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Terms &amp; Conditions and Refund &amp; Cancellation Policy
            </h1>
            <p className="text-sm text-slate-300">
              Effective Date: December 2026 · IGTS GATE 2027 (Dhanak 2027, IIST Thiruvananthapuram)
            </p>
            <div className="pt-2 flex flex-wrap gap-3 text-xs font-medium">
              <Link
                href="/privacy-policy"
                className="px-3 py-1 rounded-md bg-transparent hover:bg-white/10 text-slate-300 hover:text-white border border-white/15 transition"
              >
                ← Privacy Policy
              </Link>
              <span className="px-3 py-1 rounded-md bg-white/10 text-white border border-white/20">
                Terms &amp; Conditions
              </span>
              <a
                href="#refund-policy"
                className="px-3 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 transition"
              >
                Jump to Refund &amp; Cancellation ↓
              </a>
            </div>
          </div>
        </section>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 mt-10 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-10 text-sm sm:text-base text-slate-700 leading-relaxed space-y-5">
          <p>
            By accessing this portal, creating a candidate account, or booking any test series
            ticket for <strong>IGTS — IIST GATE Test Series (Dhanak 2027)</strong>, you agree to be
            bound by these Terms &amp; Conditions, our Refund &amp; Cancellation Policy, and our{" "}
            <Link href="/privacy-policy" className="text-[#0f4c81] underline font-medium">
              Privacy Policy
            </Link>
            .
          </p>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-2">
            1. Program Organizer &amp; Independence Notice
          </h2>
          <p>
            IGTS is a student-led academic mock examination series organized under{" "}
            <strong>Dhanak 2027</strong> by students at the{" "}
            <strong>Indian Institute of Space Science and Technology (IIST)</strong>, Valiamala,
            Thiruvananthapuram, Kerala 695547. IGTS is an independent preparatory test platform and
            is not affiliated with IITs, IISc, or the official GATE organizing institute.
          </p>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-2">
            2. Account Eligibility &amp; Candidate Responsibilities
          </h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              You must provide accurate personal and academic details (full name, valid email
              address, 10-digit mobile number, engineering stream, and institution).
            </li>
            <li>
              To ensure seamless ticket linking, you must use the{" "}
              <strong>same email address</strong> on <strong>TiQr Events</strong> checkout that you
              use to sign in on <code>igts.dhanakiist.org</code>.
            </li>
            <li>
              Each enrollment is strictly single-user. Account sharing, screen recording, automated
              scraping, or redistribution of mock questions and worked solutions is strictly
              prohibited.
            </li>
          </ul>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-2">
            3. Pricing, Ticketing &amp; Payments by TiQr Events
          </h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              All test series ticket fees are listed and settled in Indian Rupees (INR): currently{" "}
              <strong>₹120/-</strong> for an individual 3-test package (<strong>Pack 1</strong> or{" "}
              <strong>Pack 2</strong>) and <strong>₹200/-</strong> for the 6-test{" "}
              <strong>Combo Pack (Pack 1 + Pack 2)</strong> per engineering stream (ECE, Aerospace,
              or Mechanical).
            </li>
            <li>
              Online ticket bookings and payments (UPI, debit/credit cards, and netbanking) are
              powered securely by{" "}
              <a
                href={TIQR_SHORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0f4c81] underline font-semibold"
              >
                TiQr Events
              </a>{" "}
              (<code>tiqr.events</code>, operated by <em>TiQr Labs Private Limited</em>). Standard
              TiQr Events platform/ticketing convenience fees and applicable GST are displayed
              transparently on TiQr Events prior to payment completion.
            </li>
            <li>
              After completing ticket payment on TiQr Events, candidates submit their{" "}
              <strong>TiQr Ticket / Booking ID</strong> (or UPI UTR reference) on the IGTS
              enrollment page (or await scheduled organizer ticket sync) to unlock their mock tests
              inside <strong>My Mock Tests</strong>.
            </li>
            <li>
              The portal prevents duplicate activation of overlapping packs within the same
              engineering stream.
            </li>
          </ul>

          <h2
            id="refund-policy"
            className="scroll-mt-24 text-lg sm:text-xl font-bold text-slate-900 pt-2"
          >
            4. Refund &amp; Cancellation Policy
          </h2>
          <div className="bg-slate-50 border border-slate-200 border-l-4 border-l-[#0f4c81] rounded-md p-4 sm:p-5 space-y-3 text-sm">
            <p>
              <strong>4.1 Non-Cancellable &amp; Non-Refundable Digital Enrollments:</strong> In
              accordance with TiQr Events platform terms—under which ticket cancellation and refund
              eligibility are determined by the Event Organizer—all confirmed IGTS mock test series
              ticket purchases are <strong>final, non-cancellable, non-refundable, and non-transferable</strong>{" "}
              between engineering streams or candidate accounts once a ticket is booked or digital
              test access is unlocked.
            </p>
            <p>
              <strong>4.2 Platform Fees &amp; Ticketing Facilitator Liability:</strong> Platform
              convenience charges and applicable GST levied by <strong>TiQr Events</strong> at
              checkout are non-refundable. Per TiQr Events&apos; terms of service,{" "}
              <em>TiQr Labs Private Limited</em> acts solely as the ticketing and payment collection
              platform and bears no liability for organizer-determined refund decisions, mock release
              schedule adjustments, or lost/misplaced ticket credentials.
            </p>
            <p>
              <strong>4.3 Failed Debits, Duplicate Bookings &amp; Unactivated Tickets:</strong>
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                If money is debited from your bank or UPI account during TiQr Events checkout
                without a ticket being issued due to a banking or network interruption, the payment
                processor automatically reverses failed debits back to the original payment source
                within <strong>5–7 business days</strong>.
              </li>
              <li>
                If a valid TiQr Events ticket was issued (or if you accidentally completed a
                duplicate payment for the exact same stream and package) and your test pack has not
                yet activated on <code>igts.dhanakiist.org</code>, email{" "}
                <a
                  href="mailto:igts.dhanak@gmail.com"
                  className="text-[#0f4c81] underline font-semibold"
                >
                  igts.dhanak@gmail.com
                </a>{" "}
                within <strong>7 calendar days</strong> with your <strong>TiQr Ticket / Booking ID</strong>,
                payment receipt/UTR, and registered IGTS email. Verified bookings will be unlocked
                promptly, and verified duplicate charges for the identical package will be approved
                for refund processing to the original payment method within{" "}
                <strong>7–10 business days</strong> (excluding non-refundable gateway/platform
                charges, if any).
              </li>
            </ul>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-2">
            5. Live Examination Conduct &amp; Device Rules
          </h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              Enrolled mock tests can be attempted <strong>at any time (24×7)</strong> with an
              individual <strong>180-minute</strong> exam timer once started.
            </li>
            <li>
              Active Computer-Based Tests require a{" "}
              <strong>desktop, laptop, or tablet browser in full-screen mode</strong>. Mobile phones
              are restricted during live CBT attempts, though scorecards, analytics, and worked
              solutions can be viewed on mobile devices.
            </li>
            <li>
              Violation of exam integrity rules (copying, tampering, attempting from unauthorized
              accounts) may result in disqualification and account suspension without refund.
            </li>
          </ul>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-2">
            6. Intellectual Property &amp; Disclaimer
          </h2>
          <p>
            All mock questions, mathematical typesetting, illustrations, evaluation metrics, and site
            branding are the intellectual property of IGTS / Dhanak 2027, IIST. Expected GATE rank
            bands shown in post-test reports are indicative estimates based on mock difficulty and
            do not guarantee any official GATE rank or admission outcome.
          </p>

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 pt-2">
            7. Governing Law &amp; Support Contact
          </h2>
          <p>
            These terms are governed by the laws of India, with exclusive jurisdiction in
            Thiruvananthapuram, Kerala. For ticket activation help, billing queries, or general
            support:
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900">
              IGTS Student Coordination Team · Dhanak 2027
            </p>
            <p>
              Indian Institute of Space Science and Technology (IIST), Valiamala P.O.,
              Thiruvananthapuram, Kerala 695547
            </p>
            <p>
              Email:{" "}
              <a
                href="mailto:igts.dhanak@gmail.com"
                className="text-[#0f4c81] underline font-medium"
              >
                igts.dhanak@gmail.com
              </a>{" "}
              ·{" "}
              <Link href="/contact-us" className="text-[#0f4c81] underline font-medium">
                Contact Support
              </Link>
            </p>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
