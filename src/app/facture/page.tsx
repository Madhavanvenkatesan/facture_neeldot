'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { DateTime } from 'luxon';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import InvoicePDF from '../components/InvoicePDF';
import type { Facture } from '@/lib/db';

const PDFDownloadLink = dynamic(() => import('@react-pdf/renderer').then((mod) => mod.PDFDownloadLink), {
    ssr: false,
});

const FactureGenerator: React.FC = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const factureId = searchParams.get('id');

    const [mode, setMode] = useState<'create' | 'edit'>(factureId ? 'edit' : 'create');
    const [invoiceNumber, setInvoiceNumber] = useState<string>('');
    const [issueDate, setIssueDate] = useState<string>(DateTime.now().toISODate() ?? '');
    const [dueDate, setDueDate] = useState<string>(DateTime.now().plus({ days: 30 }).toISODate() ?? '');
    const [client, setClient] = useState<{ billTo: string }>({ billTo: '' });
    const [services, setServices] = useState<{ description: string; quantity: number; rate: number }[]>([
        { description: '', quantity: 1, rate: 0 },
    ]);
    const [notes, setNotes] = useState<string>('');
    const [terms, setTerms] = useState<string>('');
    const [amountPaid, setAmountPaid] = useState<number>(0);
    const [showPDF, setShowPDF] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const freelancer = {
        name: 'Madhavan VENKATESAN',
        address: '662 Route de vaux, 60100 Creil',
        siret: '90408466200017',
        email: 'Madhulivezz@gmail.com',
    };

    const subtotal = services.reduce((sum, s) => sum + s.quantity * s.rate, 0);
    const tax = 0;
    const balanceDue = subtotal - amountPaid;

    // Load existing facture or generate next invoice number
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
                        setAmountPaid(facture.amountPaid);
                    }
                } else {
                    const res = await fetch('/api/factures');
                    const data = await res.json();
                    const factures = data.factures as Facture[];
                    const lastNumber = factures.length > 0 ? parseInt(factures[factures.length - 1].invoiceNumber.split('-')[0]) : 0;
                    setInvoiceNumber(`${lastNumber + 1}-${new Date().getFullYear()}`);
                }
            } catch (error) {
                console.error('Error initializing form:', error);
                setInvoiceNumber(`1-${new Date().getFullYear()}`);
            }
        };
        initializeForm();
    }, [mode, factureId]);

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
            if (prevServices.length > 1) {
                const updated = prevServices.filter((_, i) => i !== index);
                setShowPDF(false);
                setTimeout(() => setShowPDF(true), 300);
                return updated;
            }
            return prevServices;
        });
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
                amountPaid,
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
                setMessage({ type: 'success', text: `Facture ${mode === 'create' ? 'créée' : 'mise à jour'} avec succès!` });
                setTimeout(() => {
                    router.push('/factures');
                }, 1500);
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
        setMode('create');
        setInvoiceNumber('');
        setIssueDate(DateTime.now().toISODate() ?? '');
        setDueDate(DateTime.now().plus({ days: 30 }).toISODate() ?? '');
        setClient({ billTo: '' });
        setServices([{ description: '', quantity: 1, rate: 0 }]);
        setNotes('');
        setTerms('');
        setAmountPaid(0);
        setMessage(null);
    };

    return (
        <div className="w-full min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 py-8">
            {/* Header */}
            <div className="w-full max-w-5xl mx-auto px-4 mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl sm:text-4xl font-bold text-slate-800">Gestionnaire de Factures</h1>
                        <p className="text-slate-600 text-sm mt-1">{mode === 'create' ? 'Créer une nouvelle facture' : 'Modifier la facture'}</p>
                    </div>
                </div>
            </div>

            {message && (
                <div className="w-full max-w-5xl mx-auto px-4 mb-6">
                    <div
                        className={`p-4 rounded-lg flex items-center gap-3 ${message.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                            }`}
                    >
                        <span>{message.type === 'success' ? '✓' : '✕'}</span>
                        {message.text}
                    </div>
                </div>
            )}

            <div id="invoice" className="w-full max-w-5xl mx-auto bg-white shadow-xl rounded-2xl p-6 sm:p-8 text-xs sm:text-sm border border-slate-100">
                {/* Header */}
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 pb-6 border-b border-slate-200">
                    <div className="w-32 sm:w-40 flex items-center justify-center mb-4 sm:mb-0">
                        <Image src="/neeldot.png" alt="logo" width={200} height={60} className="object-contain" />
                    </div>
                    <div className="flex-1 text-center sm:text-right">
                        <h2 className="text-3xl font-bold text-slate-800 mb-3">FACTURE</h2>
                        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center sm:items-center justify-center sm:justify-end">
                            <label className="font-semibold text-slate-700">N° Facture:</label>
                            <span className="print-only text-lg font-mono text-slate-800">{invoiceNumber}</span>
                            <input
                                type="text"
                                value={invoiceNumber}
                                onChange={(e) => setInvoiceNumber(e.target.value)}
                                className="border-2 border-slate-300 focus:border-blue-500 focus:outline-none p-2 w-full sm:w-32 screen-only rounded-lg bg-slate-50"
                            />
                        </div>
                    </div>
                </header>

                {/* Freelancer and Client Info */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {/* Freelancer Info */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <h3 className="font-bold text-slate-800 mb-3 text-sm">Informations Prestaires</h3>
                        <div className="space-y-1 text-xs text-slate-700 print-section">
                            <p className="font-semibold">{freelancer.name}</p>
                            <p>{freelancer.address}</p>
                            <p>SIRET: {freelancer.siret}</p>
                            <p>Email: {freelancer.email}</p>
                        </div>
                    </div>

                    {/* Dates */}
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 space-y-3">
                        <h3 className="font-bold text-slate-800 mb-3 text-sm">Dates</h3>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Date d'émission</label>
                            <span className="print-only text-slate-800 font-mono">{issueDate}</span>
                            <input
                                type="date"
                                value={issueDate}
                                onChange={(e) => setIssueDate(e.target.value)}
                                className="w-full border-2 border-slate-300 focus:border-blue-500 focus:outline-none p-2 screen-only rounded-lg text-xs bg-white"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Date d'échéance</label>
                            <span className="print-only text-slate-800 font-mono">{dueDate}</span>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full border-2 border-slate-300 focus:border-blue-500 focus:outline-none p-2 screen-only rounded-lg text-xs bg-white"
                            />
                        </div>
                    </div>

                    {/* Client Info */}
                    <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                        <h3 className="font-bold text-slate-800 mb-2 text-sm">Facturé à</h3>
                        <textarea
                            placeholder="Nom client / Entreprise..."
                            value={client.billTo}
                            onChange={(e) => setClient({ ...client, billTo: e.target.value })}
                            className="border-2 border-slate-300 focus:border-emerald-500 focus:outline-none p-2 w-full h-20 screen-only rounded-lg text-xs bg-white resize-none"
                        />
                        <div className="print-only text-xs text-slate-700 whitespace-pre-wrap">{client.billTo}</div>
                    </div>
                </section>

                {/* Services Table */}
                <section className="mb-8">
                    <h3 className="font-bold text-slate-800 mb-3 text-base">Prestations</h3>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full border-collapse text-xs">
                            <thead>
                                <tr className="bg-gradient-to-r from-slate-700 to-slate-800 text-white">
                                    <th className="p-2 text-left font-semibold">Prestation</th>
                                    <th className="p-2 text-center font-semibold w-16">Qté (H)</th>
                                    <th className="p-2 text-center font-semibold w-20">Tarif</th>
                                    <th className="p-2 text-center font-semibold w-14">TVA</th>
                                    <th className="p-2 text-center font-semibold w-20">Montant</th>
                                    <th className="p-2 w-10 screen-only font-semibold"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {services.map((service, index) => (
                                    <tr key={index} className="border-t border-slate-200 hover:bg-slate-50">
                                        <td className="p-2 align-top">
                                            <textarea
                                                value={service.description}
                                                onChange={(e) => handleServiceChange(index, 'description', e.target.value)}
                                                className="w-full border border-slate-300 focus:border-blue-500 focus:outline-none p-1 screen-only rounded text-xs bg-white resize-none h-8"
                                                placeholder="Description..."
                                            />
                                            <span className="print-only text-slate-800 block text-xs">{service.description || '-'}</span>
                                        </td>
                                        <td className="p-2 text-center align-middle">
                                            <input
                                                type="number"
                                                value={service.quantity}
                                                onChange={(e) => handleServiceChange(index, 'quantity', Number(e.target.value))}
                                                className="w-full border border-slate-300 focus:border-blue-500 focus:outline-none p-1 screen-only rounded text-xs bg-white text-center"
                                                min="1"
                                            />
                                            <span className="print-only text-slate-800">{service.quantity}</span>
                                        </td>
                                        <td className="p-2 text-center align-middle">
                                            <input
                                                type="number"
                                                value={service.rate}
                                                onChange={(e) => handleServiceChange(index, 'rate', Number(e.target.value))}
                                                className="w-full border border-slate-300 focus:border-blue-500 focus:outline-none p-1 screen-only rounded text-xs bg-white text-center"
                                                step="0.01"
                                            />
                                            <span className="print-only text-slate-800">€{service.rate.toFixed(2)}</span>
                                        </td>
                                        <td className="p-2 text-center align-middle text-slate-700">0%</td>
                                        <td className="p-2 text-center align-middle font-semibold text-slate-800">€{(service.quantity * service.rate).toFixed(2)}</td>
                                        <td className="p-2 text-center align-middle screen-only">
                                            <button
                                                onClick={() => removeService(index)}
                                                className="text-red-500 hover:text-red-700 text-lg font-bold disabled:opacity-50"
                                                disabled={services.length === 1}
                                                title="Supprimer"
                                            >
                                                ×
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <button
                        onClick={addService}
                        className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-3 py-2 rounded-lg transition screen-only"
                    >
                        + Ajouter une prestation
                    </button>
                </section>

                {/* Notes, Terms, and Totals */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    <div className="lg:col-span-2 space-y-6">
                        {/* Bank Info */}
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                            <h3 className="font-bold text-slate-800 mb-3 text-sm">Coordonnées Bancaires</h3>
                            <div className="space-y-1 text-xs text-slate-700">
                                <p><span className="font-semibold">IBAN:</span> FR68 2004 1010 0526 9833 5T02 690</p>
                                <p><span className="font-semibold">BIC:</span> PSSTFRPPLIL</p>
                                <p><span className="font-semibold">Banque:</span> La Poste</p>
                                <p><span className="font-semibold">Titulaire:</span> {freelancer.name}</p>
                                <p className="text-xs italic mt-2 text-slate-600">TVA NON APPLICABLE, Article 293 B du CGI</p>
                            </div>
                        </div>

                        {/* Notes */}
                        <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                            <label className="font-bold text-slate-800 text-sm block mb-2">Notes Additionnelles</label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="border-2 border-slate-300 focus:border-amber-500 focus:outline-none p-3 w-full h-24 screen-only rounded-lg text-xs bg-white resize-none"
                                placeholder="Ajouter des notes ou des remarques..."
                            />
                            <div className="print-only text-xs text-slate-700 whitespace-pre-wrap">{notes}</div>
                        </div>

                        {/* Terms */}
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                            <label className="font-bold text-slate-800 text-sm block mb-2">Conditions de Paiement</label>
                            <p className="text-xs text-slate-700 mb-2">100% soit <span className="font-semibold">€{balanceDue.toFixed(2)}</span> à payer 30 jours fin de mois</p>
                            <textarea
                                value={terms}
                                onChange={(e) => setTerms(e.target.value)}
                                className="border-2 border-slate-300 focus:border-purple-500 focus:outline-none p-3 w-full h-24 screen-only rounded-lg text-xs bg-white resize-none"
                                placeholder="Détails des conditions de paiement..."
                            />
                            <div className="print-only text-xs text-slate-700 whitespace-pre-wrap">{terms}</div>
                        </div>
                    </div>

                    {/* Totals */}
                    <div className="lg:col-span-1">
                        <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-lg p-5 sticky top-4">
                            <div className="space-y-3">
                                <div className="flex justify-between border-b border-slate-600 pb-2">
                                    <span className="text-sm">Sous-total HT:</span>
                                    <span className="font-mono font-semibold">€{subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-600 pb-2">
                                    <span className="text-sm">TVA (0%):</span>
                                    <span className="font-mono font-semibold">€{tax.toFixed(2)}</span>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold block">Montant Payé</label>
                                    <div className="flex items-center gap-2 screen-only">
                                        <span className="text-xs">€</span>
                                        <input
                                            type="number"
                                            value={amountPaid}
                                            onChange={(e) => setAmountPaid(Number(e.target.value))}
                                            className="w-full border-2 border-slate-400 focus:border-amber-400 focus:outline-none p-2 rounded text-sm text-slate-900 font-mono bg-slate-100"
                                            step="0.01"
                                        />
                                    </div>
                                    <span className="print-only text-lg font-mono">€{amountPaid.toFixed(2)}</span>
                                </div>
                                <div className="border-t-2 border-amber-400 pt-3 mt-3">
                                    <p className="text-xs text-slate-300 mb-1">Total TTC à payer</p>
                                    <p className="text-2xl font-bold font-mono">€{balanceDue.toFixed(2)}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <div className="w-full max-w-5xl mx-auto mt-8 px-4 screen-only">
                <div className="flex flex-col sm:flex-row gap-3 flex-wrap justify-center">
                    <button
                        onClick={() => setShowPDF(!showPDF)}
                        className="bg-slate-600 hover:bg-slate-700 active:bg-slate-800 text-white font-bold py-3 px-6 rounded-lg transition flex-1 sm:flex-none text-sm sm:text-base shadow-md hover:shadow-lg"
                    >
                        {showPDF ? '👁️ Masquer Aperçu' : '👁️ Afficher Aperçu'}
                    </button>
                    {showPDF && (
                        <PDFDownloadLink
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
                        >
                            {({ loading }) => (
                                <button
                                    className="bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none text-sm sm:text-base shadow-md hover:shadow-lg transition"
                                    disabled={loading}
                                >
                                    {loading ? '⏳ Génération...' : '📄 Télécharger le PDF'}
                                </button>
                            )}
                        </PDFDownloadLink>
                    )}
                    <button
                        onClick={clearForm}
                        className="bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold py-3 px-6 rounded-lg flex-1 sm:flex-none text-sm sm:text-base shadow-md hover:shadow-lg transition"
                    >
                        🔄 Réinitialiser
                    </button>
                    <button
                        onClick={saveFacture}
                        disabled={saving}
                        className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-none text-sm sm:text-base shadow-md hover:shadow-lg transition"
                    >
                        {saving ? '⏳ Sauvegarde...' : '💾 Sauvegarder la Facture'}
                    </button>
                </div>
            </div>

            <style jsx>{`
        @media print {
            .screen-only {
                display: none !important;
            }
            .print-only {
                display: block !important;
            }
            .print-section {
                display: block !important;
            }
            body {
                background: white;
            }
        }
        @media screen {
            .screen-only {
                display: block;
            }
            .print-only {
                display: none;
            }
        }
            `}</style>
        </div>
    );
};

export default FactureGenerator;
