import React from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CompatibilityResult } from "@/types";

export function CompatibilityBreakdown({
  result,
  compact = false,
}: {
  result: CompatibilityResult;
  compact?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C4DFD1] bg-[#EAF3EE]/60 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
            Estimated Lifestyle Compatibility
          </p>
          <p className="mt-0.5 text-xs text-[#4A5562]">
            Data confidence:{" "}
            <span className="font-medium capitalize text-[#141C24]">{result.confidence}</span>
          </p>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-3xl font-semibold text-[#1B5E42]">
            {result.score}%
          </span>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[#4A5562]">{result.summary}</p>

      <div className="space-y-2.5">
        {result.dimensions.map((dim) => (
          <div key={dim.key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#141C24]">
                {dim.label}{" "}
                <span className="font-normal text-[#6E7885]">
                  ({Math.round(dim.weight * 100)}% weight)
                </span>
              </span>
              <span className="font-mono font-semibold text-[#141C24]">{dim.score}/100</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFE9]">
              <div
                className="h-full rounded-full bg-[#1B5E42] transition-all"
                style={{ width: `${dim.score}%` }}
              />
            </div>
            {!compact && <p className="text-[11px] text-[#6E7885]">{dim.summary}</p>}
          </div>
        ))}
      </div>

      {result.sharedPreferences.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#141C24]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E42]" />
            Shared Preferences
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.sharedPreferences.map((item) => (
              <Badge key={item} variant="accent">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {result.potentialDifferences.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#141C24]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#9A5B13]" />
            Potential Differences to Discuss
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.potentialDifferences.map((item) => (
              <Badge key={item} variant="warning">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <p className="flex items-start gap-1.5 rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] p-2.5 text-[11px] leading-relaxed text-[#6E7885]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{result.disclaimer}</span>
      </p>
    </div>
  );
}
