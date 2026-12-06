import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Card>
        <CardContent className="space-y-4">
          <h1 className="text-2xl font-semibold text-[#141C24]">Terms & 18+ Safety Charter</h1>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#4A5562]">
            <li>
              <strong>18+ Eligibility:</strong> Roomie is intended exclusively for adults aged 18
              years or older seeking shared accommodation or flatmates.
            </li>
            <li>
              <strong>Estimated Compatibility:</strong> Compatibility scores reflect stated lifestyle
              and budget preferences and are not a guarantee of cohabitation outcomes.
            </li>
            <li>
              <strong>In-Person Verification:</strong> Always inspect properties in person, verify
              ownership or landlord consent, and review rental agreements independently before
              transferring deposits.
            </li>
            <li>
              <strong>Demo Content Notice:</strong> When running without live Supabase credentials,
              displayed properties and profiles are clearly marked sample entries for evaluation.
            </li>
          </ul>
          <p className="text-sm text-[#4A5562]">
            <Link href="/" className="font-medium text-[#1B5E42] hover:underline">
              ← Return to Roomie home
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
