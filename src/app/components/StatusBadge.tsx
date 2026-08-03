import type { FactureStatus } from '@/lib/format';

const styles: Record<FactureStatus, string> = {
    paid: 'border-paid/25 bg-paid/10 text-paid',
    partial: 'border-due/25 bg-due/10 text-due',
    unpaid: 'border-line-strong bg-canvas text-muted',
};

const labels: Record<FactureStatus, string> = {
    paid: 'Payée',
    partial: 'Partielle',
    unpaid: 'Impayée',
};

export default function StatusBadge({ status }: { status: FactureStatus }) {
    return (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${styles[status]}`}>
            {labels[status]}
        </span>
    );
}
