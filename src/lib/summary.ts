import type { Facture } from './db';

export interface Period {
    year: number;
    /** 1–12; omit for the whole year */
    month?: number;
}

export interface PeriodSummary {
    invoiced: number;
    invoicedCount: number;
    received: number;
    receivedCount: number;
    outstanding: number;
    /** Factures paid during the period, newest payment first */
    paid: Facture[];
}

function prefix({ year, month }: Period): string {
    return month ? `${year}-${String(month).padStart(2, '0')}` : `${year}-`;
}

export function periodSummary(factures: Facture[], period: Period): PeriodSummary {
    const p = prefix(period);
    const issued = factures.filter((f) => f.issueDate?.startsWith(p));
    const paid = factures
        .filter((f) => f.paidAt?.startsWith(p))
        .sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? ''));

    return {
        invoiced: issued.reduce((sum, f) => sum + f.subtotal, 0),
        invoicedCount: issued.length,
        received: paid.reduce((sum, f) => sum + f.subtotal, 0),
        receivedCount: paid.length,
        outstanding: issued.filter((f) => !f.paidAt).reduce((sum, f) => sum + f.subtotal, 0),
        paid,
    };
}

export function monthlyBreakdown(factures: Facture[], year: number) {
    return Array.from({ length: 12 }, (_, i) => {
        const s = periodSummary(factures, { year, month: i + 1 });
        return { month: i + 1, invoiced: s.invoiced, received: s.received };
    });
}

export function monthLabel(year: number, month: number): string {
    return new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

export function todayISO(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
