import { ShieldAlert } from 'lucide-react';

interface MedicalBannerProps {
  onOpenSafety: () => void;
}

export function MedicalBanner({ onOpenSafety }: MedicalBannerProps) {
  return (
    <div className="bg-[#EFF6FF] border-b border-blue-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-[13px] text-[#0B1F3A]">
        <div className="flex items-start sm:items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-snug">
            <span className="font-semibold">Medical Notice:</span> HealthGuard AI provides educational risk estimates only and is not a replacement for a qualified doctor or medical diagnosis.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSafety}
          className="text-left sm:text-right font-medium text-[#0F766E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          Read safety &amp; privacy policy
        </button>
      </div>
    </div>
  );
}
