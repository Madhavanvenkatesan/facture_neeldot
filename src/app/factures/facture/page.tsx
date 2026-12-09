'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DateTime } from 'luxon';
import dynamic from 'next/dynamic';
import InvoicePDF from '../../components/InvoicePDF';
import PaymentControl from '../../components/PaymentControl';
import { formatEuro } from '@/lib/format';
import type { Facture } from '@/lib/db';
import { bank, freelancer } from '@/lib/issuer';

const PDFDownloadLink = dynamic(() => import('@react-pdf/renderer').then((mod) => mod.PDFDownloadLink), {
    ssr: false,
});

const FactureForm: React.FC = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const factureId = searchParams.get('id');
    const duplicateId = searchParams.get('duplicate');

    // Derived from the URL so navigating between ?id= and ?duplicate= stays consistent
    const mode: 'create' | 'edit' = factureId ? 'edit' : 'create';

    const [duplicatedFrom, setDuplicatedFrom] = useState<string | null>(null);
    const [invoiceNumber, setInvoiceNumber] = useState<string>('');
    const [issueDate, setIssueDate] = useState<string>(DateTime.now().toISODate() ?? '');
    const [dueDate, setDueDate] = useState<string>(DateTime.now().plus({ days: 30 }).toISODate() ?? '');
    const [client, setClient] = useState<{ billTo: string }>({ billTo: '' });
    const [services, setServices] = useState<{ description: string; quantity: number; rate: number }[]>([
        { description: '', quantity: 1, rate: 0 },
    ]);
    const [notes, setNotes] = useState<string>('');
    const [terms, setTerms] = useState<string>('');
    const [paidAt, setPaidAt] = useState<string | undefined>(undefined);
    const [pdfKey, setPdfKey] = useState(0);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const subtotal = services.reduce((sum, s) => sum + s.quantity * s.rate, 0);
    const tax = 0;
    const amountPaid = paidAt ? subtotal : 0;
    const balanceDue = subtotal - amountPaid;

    // Load an existing facture, copy one, or generate the next invoice number
    useEffect(() => {
        const initializeForm = async () => {
            try {
                if (mode === 'edit' && factureId) {
                    const res = await fetch(`/api/factures/${factureId}`);
                    if (res.ok) {
                        const facture = await res.json();
                        setInvoiceNumber(facture.invoiceNumber);
                        setIssueDate(facture.issueDate);
                        setDueDate(facture.dueDate);
                        setClient(facture.client);
                        setServices(facture.services);
                        setNotes(facture.notes);
                        setTerms(facture.terms);
                        setPaidAt(facture.paidAt);
                        setDuplicatedFrom(null);
                    }
                } else {
                    const res = await fetch('/api/factures');
                    const data = await res.json();
                    const factures = data.factures as Facture[];
                    const lastNumber = factures.length > 0 ? parseInt(factures[factures.length - 1].invoiceNumber.split('-')[0]) : 0;
                    setInvoiceNumber(`${lastNumber + 1}-${new Date().getFullYear()}`);

                    // Duplicating: carry over the content, but keep a fresh number,
                    // today's dates and a zero payment — this is a brand new facture.
                    const source = duplicateId ? factures.find((f) => f.id === duplicateId) : undefined;
                    if (source) {
                        setClient({ ...source.client });
                        setServices(source.services.map((service) => ({ ...service })));
                        setNotes(source.notes);
                        setTerms(source.terms);
                        setIssueDate(DateTime.now().toISODate() ?? '');
                        setDueDate(DateTime.now().plus({ days: 30 }).toISODate() ?? '');
                        setPaidAt(undefined);
                        setDuplicatedFrom(source.invoiceNumber);
                        setPdfKey((key) => key + 1);
                    } else {
                        setDuplicatedFrom(null);
                    }
                }
            } catch (error) {
                console.error('Error initializing form:', error);
                setInvoiceNumber(`1-${new Date().getFullYear()}`);
            }
        };
        initializeForm();
    }, [mode, factureId, duplicateId]);

    const handleServiceChange = (index: number, field: string, value: string | number) => {
        const updatedServices = [...services];
        updatedServices[index] = { ...updatedServices[index], [field]: field === 'description' ? value : Number(value) };
        setServices(updatedServices);
    };

    const addService = () => {
        setServices([...services, { description: '', quantity: 1, rate: 0 }]);
    };

    const removeService = (index: number) => {
        setServices((prevServices) => {
            if (prevServices.length === 1) return prevServices;
            return prevServices.filter((_, i) => i !== index);
        });
        // Force the PDF link to rebuild its document after a row is removed
        setPdfKey((key) => key + 1);
    };

    const saveFacture = async () => {
        setSaving(true);
        setMessage(null);
        try {
            const factureData = {
                invoiceNumber,
                issueDate,
                dueDate,
                client,
                services,
                notes,
                terms,
                subtotal,
                tax,
                balanceDue,
            };

            let res;
            if (mode === 'create') {
                res = await fetch('/api/factures', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(factureData),
                });
            } else {
                res = await fetch(`/api/factures/${factureId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(factureData),
                });
            }

            if (res.ok) {
                setMessage({ type: 'success', text: `Facture ${mode === 'create' ? 'créée' : 'mise à jour'} avec succès` });
                setTimeout(() => {
                    router.push('/factures');
                }, 1200);
            } else {
                setMessage({ type: 'error', text: 'Erreur lors de la sauvegarde' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Erreur réseau' });
            console.error(error);
        } finally {
            setSaving(false);
        }
    };

    const clearForm = () => {
        setIssueDate(DateTime.now().toISODate() ?? '');
        setDueDate(DateTime.now().plus({ days: 30 }).toISODate() ?? '');
        setClient({ billTo: '' });
        setServices([{ description: '', quantity: 1, rate: 0 }]);
        setNotes('');
        setTerms('');
        setPaidAt(undefined);
        setMessage(null);
        setDuplicatedFrom(null);
        setPdfKey((key) => key + 1);
        // Drop ?id= / ?duplicate= so this becomes a plain new facture,
        // which also re-runs the effect to claim the next invoice number.
        if (factureId || duplicateId) router.replace('/factures/facture');
    };

    return (
        <div className="mx-auto max-w-6xl px-5 py-10">
            {/* Header */}
            <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href="/factures" className="text-[13px] text-muted transition-colors hover:text-ink">
                        ← Retour aux factures
                    </Link>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                        {mode === 'create' ? 'Nouvelle facture' : `Facture ${invoiceNumber}`}
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        {duplicatedFrom
                            ? `Copie de la facture ${duplicatedFrom} — modifiez le contenu puis enregistrez.`
                            : mode === 'create'
                                ? 'Complétez les informations ci-dessous.'
                                : 'Modifiez les informations puis enregistrez.'}
                    </p>
                </div>
                <div className="no-print flex gap-2">
                    {mode === 'edit' && (
                        <Link href={`/factures/facture?duplicate=${factureId}`} className="btn btn-secondary btn-sm">
                            Dupliquer
                        </Link>
                    )}
                    <button onClick={clearForm} className="btn btn-secondary btn-sm">
                        Réinitialiser
                    </button>
                </div>
            </header>

            {message && (
                <div
                    className={`mb-6 rounded-lg border px-4 py-3 text-sm ${message.type === 'success'
                        ? 'border-paid/25 bg-paid/10 text-paid'
                        : 'border-danger/25 bg-danger/10 text-danger'
                        }`}
                >
                    {message.text}
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Main column */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Details */}
                    <section className="card">
                        <h2 className="card-title">Détails</h2>
                        <div className="grid gap-5 p-5 sm:grid-cols-3">
                            <div>
                                <label className="label" htmlFor="invoiceNumber">N° de facture</label>
                                <input
                                    id="invoiceNumber"
                                    type="text"
                                    value={invoiceNumber}
                                    onChange={(e) => setInvoiceNumber(e.target.value)}
                                    className="input num"
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="issueDate">Date d&apos;émission</label>
                                <input
                                    id="issueDate"
                                    type="date"
                                    value={issueDate}
                                    onChange={(e) => setIssueDate(e.target.value)}
                                    className="input"
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="dueDate">Date d&apos;échéance</label>
                                <input
                                    id="dueDate"
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="input"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Client */}
                    <section className="card">
                        <h2 className="card-title">Facturé à</h2>
                        <div className="p-5">
                            <textarea
                                value={client.billTo}
                                onChange={(e) => setClient({ ...client, billTo: e.target.value })}
                                placeholder="Nom du client / Entreprise, adresse…"
                                className="input h-32 resize-y"
                            />
                        </div>
                    </section>

                    {/* Services */}
                    <section className="card overflow-hidden">
                        <h2 className="card-title">Prestations</h2>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-2xl text-sm">
                                <thead>
                                    <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
                                        <th className="px-5 py-2.5 font-medium">Description</th>
                                        <th className="w-24 px-3 py-2.5 text-right font-medium">Qté (h)</th>
                                        <th className="w-28 px-3 py-2.5 text-right font-medium">Tarif</th>
                                        <th className="w-32 px-3 py-2.5 text-right font-medium">Montant</th>
                                        <th className="w-12 px-3 py-2.5" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {services.map((service, index) => (
                                        <tr key={index}>
                                            <td className="px-3 py-2 align-top">
                                                <textarea
                                                    rows={2}
                                                    value={service.description}
                                                    onChange={(e) => handleServiceChange(index, 'description', e.target.value)}
                                                    placeholder="Description de la prestation"
                                                    className="input-flat resize-y"
                                                />
                                            </td>
                                            <td className="px-3 py-2 align-top">
                                                <input
                                                    type="number"
                                                    value={service.quantity}
                                                    onChange={(e) => handleServiceChange(index, 'quantity', Number(e.target.value))}
                                                    min="0"
                                                    className="input-flat num text-right"
                                                />
                                            </td>
                                            <td className="px-3 py-2 align-top">
                                                <input
                                                    type="number"
                                                    value={service.rate}
                                                    onChange={(e) => handleServiceChange(index, 'rate', Number(e.target.value))}
                                                    step="0.01"
                                                    className="input-flat num text-right"
                                                />
                                            </td>
                                            <td className="num px-3 py-3.5 text-right align-top font-medium">
                                                {formatEuro(service.quantity * service.rate)}
                                            </td>
                                            <td className="px-3 py-2 text-center align-top">
                                                <button
                                                    onClick={() => removeService(index)}
                                                    disabled={services.length === 1}
                                                    title="Supprimer la ligne"
                                                    className="rounded-md px-2 py-1 text-faint transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-faint"
                                                >
                                                    ×
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="border-t border-line px-5 py-3">
                            <button onClick={addService} className="btn btn-ghost btn-sm -ml-3">
                                + Ajouter une prestation
                            </button>
                        </div>
                    </section>

                    {/* Notes & terms */}
                    <section className="card">
                        <h2 className="card-title">Notes et conditions</h2>
                        <div className="grid gap-5 p-5 sm:grid-cols-2">
                            <div>
                                <label className="label" htmlFor="notes">Notes additionnelles</label>
                                <textarea
                                    id="notes"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Remarques à afficher sur la facture…"
                                    className="input h-28 resize-none"
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="terms">Conditions de paiement</label>
                                <textarea
                                    id="terms"
                                    value={terms}
                                    onChange={(e) => setTerms(e.target.value)}
                                    placeholder="Détails des conditions de paiement…"
                                    className="input h-28 resize-none"
                                />
                                <p className="mt-2 text-xs text-muted">
                                    100 % soit <span className="num font-medium text-ink">{formatEuro(balanceDue)}</span> à payer 30 jours fin de mois.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Issuer & bank */}
                    <section className="card">
                        <h2 className="card-title">Émetteur et coordonnées bancaires</h2>
                        <div className="grid gap-6 p-5 text-[13px] sm:grid-cols-2">
                            <dl className="space-y-1">
                                <dt className="label mb-1">Prestataire</dt>
                                <dd className="font-medium">{freelancer.name}</dd>
                                <dd className="text-muted">{freelancer.address}</dd>
                                <dd className="text-muted">SIRET&nbsp;: <span className="num">{freelancer.siret}</span></dd>
                                <dd className="text-muted">{freelancer.email}</dd>
                            </dl>
                            <dl className="space-y-1">
                                <dt className="label mb-1">Banque</dt>
                                <dd className="text-muted">IBAN&nbsp;: <span className="num text-ink">{bank.iban}</span></dd>
                                <dd className="text-muted">BIC&nbsp;: <span className="num text-ink">{bank.bic}</span></dd>
                                <dd className="text-muted">{bank.name}</dd>
                                <dd className="pt-2 text-xs italic text-faint">TVA non applicable, article 293 B du CGI</dd>
                            </dl>
                        </div>
                    </section>
                </div>

                {/* Summary */}
                <aside className="lg:col-span-1">
                    <div className="card sticky top-20 overflow-hidden">
                        <h2 className="card-title">Récapitulatif</h2>
                        <div className="space-y-4 p-5">
                            <div className="flex items-baseline justify-between text-sm">
                                <span className="text-muted">Sous-total HT</span>
                                <span className="num font-medium">{formatEuro(subtotal)}</span>
                            </div>
                            <div className="flex items-baseline justify-between text-sm">
                                <span className="text-muted">TVA (0 %)</span>
                                <span className="num font-medium">{formatEuro(tax)}</span>
                            </div>

                            <div className="border-t border-line pt-4">
                                <p className="label">Paiement</p>
                                {mode === 'edit' && factureId ? (
                                    <PaymentControl
                                        block
                                        factureId={factureId}
                                        paidAt={paidAt}
                                        onChange={(updated) => {
                                            setPaidAt(updated.paidAt);
                                            setPdfKey((key) => key + 1);
                                        }}
                                        onError={(text) => setMessage({ type: 'error', text })}
                                    />
                                ) : (
                                    <p className="text-[13px] text-faint">Enregistrez la facture pour la marquer payée.</p>
                                )}
                            </div>

                            <div className="border-t border-line pt-4">
                                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Reste à payer</p>
                                <p className="num mt-1 text-3xl font-semibold">{formatEuro(balanceDue)}</p>
                            </div>
                        </div>

                        <div className="no-print space-y-2 border-t border-line bg-canvas p-5">
                            <button onClick={saveFacture} disabled={saving} className="btn btn-primary w-full">
                                {saving ? 'Enregistrement…' : 'Enregistrer la facture'}
                            </button>
                            <PDFDownloadLink
                                key={pdfKey}
                                document={
                                    <InvoicePDF
                                        invoiceNumber={invoiceNumber}
                                        issueDate={issueDate}
                                        dueDate={dueDate}
                                        freelancer={freelancer}
                                        client={client}
                                        services={services}
                                        notes={notes}
                                        terms={terms}
                                        subtotal={subtotal}
                                        tax={tax}
                                        amountPaid={amountPaid}
                                        balanceDue={balanceDue}
                                    />
                                }
                                fileName={`Facture_${invoiceNumber}.pdf`}
                                className="block"
                            >
                                {({ loading }) => (
                                    <button className="btn btn-secondary w-full" disabled={loading}>
                                        {loading ? 'Génération…' : 'Télécharger le PDF'}
                                    </button>
                                )}
                            </PDFDownloadLink>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default function FacturePage() {
    return (
        <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-10 text-sm text-muted">Chargement…</div>}>
            <FactureForm />
        </Suspense>
    );
}
