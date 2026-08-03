'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import StatusBadge from './components/StatusBadge';
import { clientName, factureStatus, formatDate, formatEuro } from '@/lib/format';
import type { Facture } from '@/lib/db';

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
  const [factures, setFactures] = useState<Facture[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/factures');
        const data = await res.json();
        setStats(data.stats);
        setFactures(data.factures);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const recent = [...factures].reverse().slice(0, 5);

  const cards = [
    { label: 'Factures', value: loading ? '—' : String(stats.totalFactures), tone: 'text-ink' },
    { label: 'Montant total HT', value: loading ? '—' : formatEuro(stats.totalAmount), tone: 'text-ink' },
    { label: 'Encaissé', value: loading ? '—' : formatEuro(stats.totalPaid), tone: 'text-paid' },
    { label: 'À percevoir', value: loading ? '—' : formatEuro(stats.totalDue), tone: 'text-due' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Tableau de bord</h1>
        <p className="mt-1 text-sm text-muted">Gestion locale et sécurisée de vos factures.</p>
      </header>

      {/* Statistics */}
      <section className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-surface p-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{card.label}</p>
            <p className={`num mt-2 text-2xl font-semibold ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </section>

      {/* Recent invoices */}
      <section className="card mt-8 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold tracking-tight">Dernières factures</h2>
          <Link href="/factures" className="text-[13px] text-muted transition-colors hover:text-ink">
            Tout voir →
          </Link>
        </div>

        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-muted">Chargement…</p>
        ) : recent.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-muted">Aucune facture pour le moment.</p>
            <Link href="/factures/facture" className="btn btn-secondary btn-sm mt-4">
              Créer la première facture
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((facture) => (
              <li key={facture.id}>
                <Link
                  href={`/factures/facture?id=${facture.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-canvas"
                >
                  <span className="num w-20 shrink-0 text-sm font-medium">{facture.invoiceNumber}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-muted">
                    {clientName(facture.client.billTo) || 'Sans client'}
                  </span>
                  <span className="hidden text-[13px] text-faint sm:block">{formatDate(facture.createdAt)}</span>
                  <StatusBadge status={factureStatus(facture)} />
                  <span className="num w-28 shrink-0 text-right text-sm font-medium">
                    {formatEuro(facture.subtotal)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
