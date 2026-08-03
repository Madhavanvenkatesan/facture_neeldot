export type FactureStatus = 'paid' | 'partial' | 'unpaid';

const euro = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
});

export function formatEuro(amount: number): string {
    return euro.format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fr-FR');
}

/** Client blocks are multi-line (name, address, SIRET) — lists only want the first line. */
export function clientName(billTo: string): string {
    return billTo.split('\n').map((line) => line.trim()).find(Boolean) ?? '';
}

export function factureStatus({ subtotal, amountPaid }: { subtotal: number; amountPaid: number }): FactureStatus {
    if (subtotal > 0 && amountPaid >= subtotal) return 'paid';
    if (amountPaid > 0) return 'partial';
    return 'unpaid';
}
