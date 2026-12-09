'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import StatusBadge from '../components/StatusBadge';
import PaymentControl from '../components/PaymentControl';
import DownloadPdfButton from '../components/DownloadPdfButton';
import { clientName, factureStatus, formatDate, formatEuro } from '@/lib/format';
import type { Facture } from '@/lib/db';

export default function FacturesList() {
    const [factures, setFactures] = useState<Facture[]>([]);
    const [stats, setStats] = useState({
        totalFactures: 0,
        totalAmount: 0,
        totalPaid: 0,
        totalDue: 0,
    });
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        fetchFactures();
    }, []);

    const fetchFactures = async () => {
        try {
            const res = await fetch('/api/factures');
            const data = await res.json();
            setFactures(data.factures);
            setStats(data.stats);
        } catch {
            setMessage({ type: 'error', text: 'Erreur lors du chargement des factures' });
        } finally {
            setLoading(false);
        }
    };

    const deleteFacture = async (id: string) => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) return;

        try {
            const res = await fetch(`/api/factures/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setMessage({ type: 'success', text: 'Facture supprimée avec succès' });
                fetchFactures();
            } else {
                setMessage({ type: 'error', text: 'Erreur lors de la suppression' });
            }
        } catch {
            setMessage({ type: 'error', text: 'Erreur réseau' });
        }
    };

    return (
        <div className="mx-auto max-w-6xl px-5 py-10">
            <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Mes factures</h1>
                    <p className="mt-1 text-sm text-muted">
                        {loading ? 'Chargement…' : `${stats.totalFactures} facture${stats.totalFactures > 1 ? 's' : ''} enregistrée${stats.totalFactures > 1 ? 's' : ''}`}
                    </p>
                </div>

                <dl className="flex items-center gap-6 text-sm">
                    <div>
                        <dt className="text-[11px] uppercase tracking-wider text-muted">Total HT</dt>
                        <dd className="num mt-0.5 font-medium">{formatEuro(stats.totalAmount)}</dd>
                    </div>
                    <div>
                        <dt className="text-[11px] uppercase tracking-wider text-muted">Encaissé</dt>
                        <dd className="num mt-0.5 font-medium text-paid">{formatEuro(stats.totalPaid)}</dd>
                    </div>
                    <div>
                        <dt className="text-[11px] uppercase tracking-wider text-muted">À percevoir</dt>
                        <dd className="num mt-0.5 font-medium text-due">{formatEuro(stats.totalDue)}</dd>
                    </div>
                </dl>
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

            <div className="card overflow-hidden">
                {loading ? (
                    <p className="px-5 py-16 text-center text-sm text-muted">Chargement…</p>
                ) : factures.length === 0 ? (
                    <div className="px-5 py-16 text-center">
                        <p className="text-sm font-medium">Aucune facture</p>
                        <p className="mt-1 text-sm text-muted">Créez votre première facture pour commencer.</p>
                        <Link href="/factures/facture" className="btn btn-primary btn-sm mt-5">
                            Nouvelle facture
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-3xl text-sm">
                            <thead>
                                <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
                                    <th className="px-5 py-3 font-medium">N°</th>
                                    <th className="px-5 py-3 font-medium">Client</th>
                                    <th className="px-5 py-3 font-medium">Date</th>
                                    <th className="px-5 py-3 font-medium">Statut</th>
                                    <th className="px-5 py-3 text-right font-medium">Montant</th>
                                    <th className="px-5 py-3 text-right font-medium">Paiement</th>
                                    <th className="px-5 py-3" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {factures.map((facture) => (
                                    <tr key={facture.id} className="transition-colors hover:bg-canvas">
                                        <td className="num px-5 py-3.5 font-medium">{facture.invoiceNumber}</td>
                                        <td className="max-w-[16rem] truncate px-5 py-3.5 text-muted">
                                            {clientName(facture.client.billTo) || '—'}
                                        </td>
                                        <td className="px-5 py-3.5 text-faint">{formatDate(facture.createdAt)}</td>
                                        <td className="px-5 py-3.5">
                                            <StatusBadge status={factureStatus(facture)} />
                                        </td>
                                        <td className="num px-5 py-3.5 text-right font-medium">{formatEuro(facture.subtotal)}</td>
                                        <td className="px-5 py-3.5 text-right">
                                            <PaymentControl
                                                factureId={facture.id}
                                                paidAt={facture.paidAt}
                                                onChange={() => {
                                                    setMessage(null);
                                                    fetchFactures();
                                                }}
                                                onError={(text) => setMessage({ type: 'error', text })}
                                            />
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex justify-end gap-1">
                                                <DownloadPdfButton facture={facture} />
                                                <Link
                                                    href={`/factures/facture?id=${facture.id}`}
                                                    className="btn btn-ghost btn-sm"
                                                >
                                                    Éditer
                                                </Link>
                                                <Link
                                                    href={`/factures/facture?duplicate=${facture.id}`}
                                                    className="btn btn-ghost btn-sm"
                                                    title="Créer une nouvelle facture à partir de celle-ci"
                                                >
                                                    Dupliquer
                                                </Link>
                                                <button
                                                    onClick={() => deleteFacture(facture.id)}
                                                    className="btn btn-danger btn-sm"
                                                >
                                                    Supprimer
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
