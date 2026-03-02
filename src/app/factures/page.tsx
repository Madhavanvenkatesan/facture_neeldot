'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
        } catch (error) {
            setMessage({ type: 'error', text: 'Erreur lors du chargement des factures' });
        } finally {
            setLoading(false);
        }
    };

    const deleteFacture = async (id: string) => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cette facture?')) return;

        try {
            const res = await fetch(`/api/factures/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setMessage({ type: 'success', text: 'Facture supprimée avec succès' });
                fetchFactures();
            } else {
                setMessage({ type: 'error', text: 'Erreur lors de la suppression' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Erreur réseau' });
        }
    };

    return (
        <div className="w-full min-h-screen bg-gray-100 py-8">
            {/* Navigation */}
            <div className="w-full bg-white shadow mb-8">
                <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
                    <Link href="/" className="text-blue-600 hover:text-blue-800 font-semibold">
                        ← Retour au tableau de bord
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-800">Mes Factures</h1>
                    <Link href="/facture" className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
                        + Nouvelle Facture
                    </Link>
                </div>
            </div>

            {/* Messages */}
            {message && (
                <div className="max-w-6xl mx-auto px-4 mb-6">
                    <div
                        className={`p-4 rounded ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}
                    >
                        {message.text}
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            <div className="max-w-6xl mx-auto px-4 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg shadow p-6">
                    <p className="text-gray-600 text-sm">Total factures</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.totalFactures}</p>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                    <p className="text-gray-600 text-sm">Montant total</p>
                    <p className="text-3xl font-bold text-gray-800">€{stats.totalAmount.toFixed(2)}</p>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                    <p className="text-gray-600 text-sm">Montant payé</p>
                    <p className="text-3xl font-bold text-green-600">€{stats.totalPaid.toFixed(2)}</p>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                    <p className="text-gray-600 text-sm">À percevoir</p>
                    <p className="text-3xl font-bold text-orange-600">€{stats.totalDue.toFixed(2)}</p>
                </div>
            </div>

            {/* Factures Table */}
            <div className="max-w-6xl mx-auto px-4">
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center text-gray-600">Chargement...</div>
                    ) : factures.length === 0 ? (
                        <div className="p-8 text-center text-gray-600">
                            <p>Aucune facture trouvée.</p>
                            <Link href="/facture" className="text-blue-600 hover:underline mt-2 inline-block">
                                Créer une nouvelle facture
                            </Link>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-200 border-b">
                                    <tr>
                                        <th className="px-6 py-3 text-left font-semibold">N° Facture</th>
                                        <th className="px-6 py-3 text-left font-semibold">Client</th>
                                        <th className="px-6 py-3 text-right font-semibold">Montant</th>
                                        <th className="px-6 py-3 text-right font-semibold">Payé</th>
                                        <th className="px-6 py-3 text-right font-semibold">Reste</th>
                                        <th className="px-6 py-3 text-left font-semibold">Date de création</th>
                                        <th className="px-6 py-3 text-center font-semibold">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {factures.map((facture) => (
                                        <tr key={facture.id} className="border-b hover:bg-gray-50">
                                            <td className="px-6 py-4 font-semibold">{facture.invoiceNumber}</td>
                                            <td className="px-6 py-4">{facture.client.billTo.substring(0, 30)}</td>
                                            <td className="px-6 py-4 text-right">€{facture.subtotal.toFixed(2)}</td>
                                            <td className="px-6 py-4 text-right text-green-600">€{facture.amountPaid.toFixed(2)}</td>
                                            <td className="px-6 py-4 text-right text-orange-600">€{facture.balanceDue.toFixed(2)}</td>
                                            <td className="px-6 py-4">{new Date(facture.createdAt).toLocaleDateString('fr-FR')}</td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => (window.location.href = `/facture?id=${facture.id}`)}
                                                        className="text-blue-600 hover:text-blue-800 text-sm font-semibold"
                                                    >
                                                        Éditer
                                                    </button>
                                                    <button
                                                        onClick={() => deleteFacture(facture.id)}
                                                        className="text-red-600 hover:text-red-800 text-sm font-semibold"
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
        </div>
    );
}
