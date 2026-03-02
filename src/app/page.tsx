'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface Stats {
  totalFactures: number;
  totalAmount: number;
  totalPaid: number;
  totalDue: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalFactures: 0,
    totalAmount: 0,
    totalPaid: 0,
    totalDue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/factures');
        const data = await res.json();
        setStats(data.stats);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="w-full min-h-screen bg-gray-100 py-8">
      {/* Header */}
      <div className="w-full bg-white shadow mb-8">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <Image src="/neeldot.png" alt="logo" width={120} height={40} className="object-contain" />
            <h1 className="text-3xl font-bold text-gray-800">Gestionnaire de Factures</h1>
          </div>
          <p className="text-gray-600">Gestion locale et sécurisée de vos factures</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4">
        {/* Quick Actions */}
        <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/facture" className="bg-green-600 hover:bg-green-700 text-white font-bold py-6 px-8 rounded-lg shadow-lg text-center text-lg transition">
            + Créer une nouvelle facture
          </Link>
          <Link href="/factures" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-6 px-8 rounded-lg shadow-lg text-center text-lg transition">
            📋 Voir toutes les factures
          </Link>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-semibold uppercase">Total factures</p>
            <p className="text-4xl font-bold text-gray-800 mt-2">{loading ? '-' : stats.totalFactures}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-semibold uppercase">Montant total HT</p>
            <p className="text-4xl font-bold text-gray-800 mt-2">{loading ? '-' : `€${stats.totalAmount.toFixed(2)}`}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-semibold uppercase">Montant payé</p>
            <p className="text-4xl font-bold text-green-600 mt-2">{loading ? '-' : `€${stats.totalPaid.toFixed(2)}`}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm font-semibold uppercase">À percevoir</p>
            <p className="text-4xl font-bold text-orange-600 mt-2">{loading ? '-' : `€${stats.totalDue.toFixed(2)}`}</p>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-8">
            <h2 className="text-xl font-bold text-gray-800 mb-4">📁 Stockage local</h2>
            <p className="text-gray-600 mb-4">
              Toutes vos factures sont stockées localement sur votre appareil. Aucune donnée n'est envoyée à des serveurs externes.
            </p>
            <ul className="text-gray-600 text-sm space-y-2">
              <li>✅ Données sauvegardées dans le dossier `/data`</li>
              <li>✅ Totalement sécurisé et privé</li>
              <li>✅ Fonctionnalités CRUD complètes</li>
              <li>✅ Sauvegarde automatique</li>
            </ul>
          </div>

          <div className="bg-white rounded-lg shadow p-8">
            <h2 className="text-xl font-bold text-gray-800 mb-4">🚀 Fonctionnalités</h2>
            <ul className="text-gray-600 text-sm space-y-2">
              <li>📝 Créer de nouvelles factures</li>
              <li>✏️ Éditer les factures existantes</li>
              <li>📥 Télécharger les factures en PDF</li>
              <li>📊 Statistiques et résumés globaux</li>
              <li>🗑️ Supprimer les factures</li>
              <li>🔍 Rechercher et filtrer les factures</li>
            </ul>
          </div>
        </div>

        {/* Footer Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg shadow p-8 mt-8">
          <h3 className="text-lg font-bold text-blue-900 mb-3">ℹ️ Comment ça marche?</h3>
          <p className="text-blue-800 mb-3">
            Ce gestionnaire de factures fonctionne entièrement en local sur votre ordinateur. Voici comment utiliser l'application:
          </p>
          <ol className="text-blue-800 space-y-2 text-sm ml-4 list-decimal">
            <li>Cliquez sur &quot;Créer une nouvelle facture&quot; pour commencer</li>
            <li>Remplissez les détails du client et des services</li>
            <li>Téléchargez le PDF si vous le souhaitez</li>
            <li>Cliquez sur &quot;Sauvegarder la facture&quot; pour l'enregistrer localement</li>
            <li>Consultez &quot;Mes factures&quot; pour gérer toutes vos factures</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
