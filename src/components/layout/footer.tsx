import Link from "next/link";
import { RoomieLogo } from "@/components/navigation/navbar";

export function Footer() {
  return (
    <footer className="border-t border-[#E6E1D8] bg-[#F3EFE9]/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <RoomieLogo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#4A5562]">
              Compatibility-first flatmate discovery and shared housing across India&apos;s major
              work and university hubs. Designed for transparent, adult (18+) co-living decisions.
            </p>
            <p className="mt-4 text-xs text-[#6E7885]">
              Eligibility: Roomie is strictly intended for adults aged 18 and above. Compatibility
              scores are estimated lifestyle indicators, not guarantees.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141C24]">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#4A5562]">
              <li>
                <Link href="/flatmates" className="hover:text-[#1B5E42]">
                  Find Flatmates
                </Link>
              </li>
              <li>
                <Link href="/properties" className="hover:text-[#1B5E42]">
                  Explore Homes
                </Link>
              </li>
              <li>
                <Link href="/properties/create" className="hover:text-[#1B5E42]">
                  Publish a Listing
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-[#1B5E42]">
                  AI Search Assistant
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141C24]">
              Account & Legal
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#4A5562]">
              <li>
                <Link href="/dashboard" className="hover:text-[#1B5E42]">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="hover:text-[#1B5E42]">
                  Onboarding & Preferences
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#1B5E42]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#1B5E42]">
                  Terms & 18+ Safety Charter
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E6E1D8] pt-6 text-xs text-[#6E7885] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Roomie India. All sample listings are explicitly labelled.</p>
          <p>Bengaluru • Mumbai • Pune • Delhi NCR • Hyderabad • Kolkata • Chennai</p>
        </div>
      </div>
    </footer>
  );
}
