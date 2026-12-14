import { FlaskConical } from 'lucide-react';

interface DemoHintProps {
  label: string;
  value?: string | null;
  className?: string;
}

export function DemoHint({ label, value, className = '' }: DemoHintProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[9px] border border-[#FC4646]/35 bg-[#FFF1F1] px-3 py-2 text-xs text-[#991B1B] ${className}`}
    >
      <span className="flex items-center gap-1.5 font-bold uppercase tracking-[0.08em] text-[#FC4646]">
        <FlaskConical size={14} aria-hidden="true" />
        Demo
      </span>
      <span className="font-medium">{label}</span>
      {value ? (
        <code className="rounded-[5px] bg-white px-2 py-0.5 font-mono font-bold text-[#B91C1C] shadow-sm ring-1 ring-[#FC4646]/20">
          {value}
        </code>
      ) : null}
    </div>
  );
}
