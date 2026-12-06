import { NextResponse } from "next/server";
import { isGeminiConfigured, isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
    mode: isSupabaseConfigured() ? "supabase" : "demo",
  });
}
