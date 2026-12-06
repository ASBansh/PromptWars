import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Card>
        <CardContent className="space-y-4">
          <h1 className="text-2xl font-semibold text-[#141C24]">Roomie Privacy Overview</h1>
          <p className="text-sm leading-relaxed text-[#4A5562]">
            Roomie collects only the housing, city, budget, and lifestyle preferences you choose to
            share for flatmate compatibility matching. Authentication email addresses and private
            credentials are never exposed in public discovery profiles.
          </p>
          <p className="text-sm leading-relaxed text-[#4A5562]">
            When connected to Supabase, Row Level Security (RLS) policies restrict profile edits,
            property modifications, saved listings, and connection requests strictly to authorized
            owners and participants.
          </p>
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
