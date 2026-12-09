'use client';

import React, { useState } from 'react';
import type { Facture } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { todayISO } from '@/lib/summary';

interface Props {
    factureId: string;
    paidAt?: string;
    onChange: (updated: Facture) => void;
    onError?: (text: string) => void;
    /** Stacked layout for the editor sidebar */
    block?: boolean;
}

export default function PaymentControl({ factureId, paidAt, onChange, onError, block }: Props) {
    const [open, setOpen] = useState(false);
    const [date, setDate] = useState(todayISO());
    const [busy, setBusy] = useState(false);

    const call = async (method: 'POST' | 'DELETE') => {
        setBusy(true);
        try {
            const res = await fetch(`/api/factures/${factureId}/payment`, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: method === 'POST' ? JSON.stringify({ date }) : undefined,
            });
            if (!res.ok) throw new Error();
            onChange(await res.json());
            setOpen(false);
        } catch {
            onError?.('Erreur lors de la mise à jour du paiement');
        } finally {
            setBusy(false);
        }
    };

    if (paidAt) {
        return (
            <div className={block ? 'space-y-2' : 'flex items-center justify-end gap-2'}>
                <span className="text-[13px] text-paid">Payée le {formatDate(paidAt)}</span>
                <button
                    onClick={() => confirm('Annuler ce paiement ?') && call('DELETE')}
                    disabled={busy}
                    className={`btn btn-ghost btn-sm ${block ? 'w-full' : ''}`}
                >
                    Annuler{block ? ' le paiement' : ''}
                </button>
            </div>
        );
    }

    if (!open) {
        return (
            <button onClick={() => setOpen(true)} className={`btn btn-secondary btn-sm ${block ? 'w-full' : ''}`}>
                Marquer payée
            </button>
        );
    }

    return (
        <div className={block ? 'space-y-2' : 'flex items-center justify-end gap-1'}>
            <input
                type="date"
                value={date}
                max={todayISO()}
                onChange={(e) => setDate(e.target.value)}
                className={`input py-1 text-[13px] ${block ? 'w-full' : 'w-36'}`}
                aria-label="Date de réception du paiement"
            />
            <div className={block ? 'flex gap-2' : 'flex gap-1'}>
                <button onClick={() => call('POST')} disabled={busy || !date} className={`btn btn-primary btn-sm ${block ? 'flex-1' : ''}`}>
                    Confirmer
                </button>
                <button onClick={() => setOpen(false)} disabled={busy} className="btn btn-ghost btn-sm" aria-label="Fermer">
                    ✕
                </button>
            </div>
        </div>
    );
}
