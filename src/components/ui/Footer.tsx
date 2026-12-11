export interface FooterProps {
  rightLabel?: string;
}

export function Footer({ rightLabel = 'PUBLIC EVENT GUIDE' }: FooterProps) {
  return (
    <footer className="w-full mt-10">
      <div className="max-w-container mx-auto px-5 md:px-10">
        <div className="py-5 border-t border-ink-15 flex items-center justify-between gap-4">
          <span className="text-[12px] leading-[16px] font-semibold text-ink">
            StageSync
          </span>
          <span className="type-eyebrow text-ink-45">{rightLabel}</span>
        </div>
      </div>
    </footer>
  );
}
