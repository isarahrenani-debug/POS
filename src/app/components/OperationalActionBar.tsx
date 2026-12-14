import type { ReactNode } from 'react';

interface OperationalActionBarProps {
  children: ReactNode;
  status?: string | null;
  statusTone?: 'neutral' | 'warning';
  actionsAlign?: 'start' | 'end';
}

export function OperationalActionBar({
  children,
  status,
  statusTone = 'neutral',
  actionsAlign = 'end',
}: OperationalActionBarProps) {
  return (
    <section className="sticky bottom-3 z-20 rounded-[16px] border border-[#CFCFCF] bg-white/95 p-3 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-sm">
      <div className={`flex flex-col gap-2 2xl:flex-row 2xl:items-center ${
        status && actionsAlign === 'end' ? '2xl:justify-between' : '2xl:justify-start'
      }`}>
        {status ? (
          <div className={`text-xs ${
            statusTone === 'warning' ? 'text-[#92400E]' : 'text-[#4D4D4D]'
          }`}>
            {status}
          </div>
        ) : null}
        <div className={`flex flex-wrap gap-2 ${
          actionsAlign === 'start' ? 'justify-start' : 'justify-end'
        }`}>
          {children}
        </div>
      </div>
    </section>
  );
}
