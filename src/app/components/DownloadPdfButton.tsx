'use client';

import React, { useState } from 'react';
import type { Facture } from '@/lib/db';
import { freelancer } from '@/lib/issuer';

/** Builds the PDF on click (not on render) so a long list stays fast. */
export default function DownloadPdfButton({ facture }: { facture: Facture }) {
    const [busy, setBusy] = useState(false);

    const download = async () => {
        setBusy(true);
        try {
            const [{ pdf }, { default: InvoicePDF }] = await Promise.all([
                import('@react-pdf/renderer'),
                import('./InvoicePDF'),
            ]);
            const blob = await pdf(
                <InvoicePDF
                    invoiceNumber={facture.invoiceNumber}
                    issueDate={facture.issueDate}
                    dueDate={facture.dueDate}
                    freelancer={freelancer}
                    client={facture.client}
                    services={facture.services}
                    notes={facture.notes}
                    terms={facture.terms}
                    subtotal={facture.subtotal}
                    tax={facture.tax}
                    amountPaid={facture.amountPaid}
                    balanceDue={facture.balanceDue}
                />,
            ).toBlob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Facture_${facture.invoiceNumber}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Erreur lors de la génération du PDF');
        } finally {
            setBusy(false);
        }
    };

    return (
        <button onClick={download} disabled={busy} className="btn btn-ghost btn-sm" title="Télécharger le PDF">
            {busy ? 'PDF…' : 'PDF'}
        </button>
    );
}
