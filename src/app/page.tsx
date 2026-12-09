'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import StatusBadge from './components/StatusBadge';
import { clientName, factureStatus, formatDate, formatEuro } from '@/lib/format';
import type { Facture } from '@/lib/db';
import { monthLabel, monthlyBreakdown, periodSummary, type PeriodSummary } from '@/lib/summary';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

function SummaryCard({ title, summary, loading }: { title: string; summary: PeriodSummary; loading: boolean }) {
  const rows = [
    { label: 'Facturé', value: summary.invoiced, count: summary.invoicedCount, tone: 'text-ink' },
    { label: 'Encaissé', value: summary.received, count: summary.receivedCount, tone: 'text-paid' },
    { label: 'Reste à percevoir', value: summary.outstanding, tone: 'text-due' },
  ];
  return (
    <div className="bg-surface p-5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{title}</p>
      <dl className="mt-4 grid grid-cols-3 gap-4">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-[12px] text-muted">{row.label}</dt>
            <dd className={`num mt-1 text-xl font-semibold ${row.tone}`}>{loading ? '—' : formatEuro(row.value)}</dd>
            {row.count !== undefined && !loading && (
              <dd className="text-[12px] text-faint">
                {row.count} facture{row.count > 1 ? 's' : ''}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}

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

  const now = new Date();
  const [period, setPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const isCurrent = period.year === now.getFullYear() && period.month === now.getMonth() + 1;
  const shiftMonth = (delta: number) =>
    setPeriod(({ year, month }) => {
      const d = new Date(year, month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });

  const monthSummary = periodSummary(factures, period);
  const yearSummary = periodSummary(factures, { year: period.year });
  const breakdown = monthlyBreakdown(factures, period.year);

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

      {/* Invoiced vs received for the selected month / year */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight">Facturé et encaissé</h2>
          <div className="flex items-center gap-1">
            <button onClick={() => shiftMonth(-1)} className="btn btn-ghost btn-sm" aria-label="Mois précédent">‹</button>
            <span className="w-32 text-center text-[13px] capitalize">{monthLabel(period.year, period.month)}</span>
            <button onClick={() => shiftMonth(1)} disabled={isCurrent} className="btn btn-ghost btn-sm" aria-label="Mois suivant">›</button>
            {!isCurrent && (
              <button
                onClick={() => setPeriod({ year: now.getFullYear(), month: now.getMonth() + 1 })}
                className="btn btn-ghost btn-sm"
              >
                Aujourd&apos;hui
              </button>
            )}
          </div>
        </div>
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-2">
          <SummaryCard
            title={isCurrent ? `Ce mois-ci · ${monthLabel(period.year, period.month)}` : monthLabel(period.year, period.month)}
            summary={monthSummary}
            loading={loading}
          />
          <SummaryCard
            title={period.year === now.getFullYear() ? `Cette année · ${period.year}` : `Année ${period.year}`}
            summary={yearSummary}
            loading={loading}
          />
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Payments received in the selected month */}
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold tracking-tight">
            Paiements reçus · <span className="capitalize">{monthLabel(period.year, period.month)}</span>
          </h2>
          {monthSummary.paid.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">{loading ? 'Chargement…' : 'Aucun paiement reçu ce mois-ci.'}</p>
          ) : (
            <ul className="divide-y divide-line">
              {monthSummary.paid.map((facture) => (
                <li key={facture.id}>
                  <Link
                    href={`/factures/facture?id=${facture.id}`}
                    className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-canvas"
                  >
                    <span className="w-20 shrink-0 text-[13px] text-faint">{formatDate(facture.paidAt!)}</span>
                    <span className="num w-16 shrink-0 text-sm font-medium">{facture.invoiceNumber}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-muted">{clientName(facture.client.billTo) || '—'}</span>
                    <span className="num shrink-0 text-sm font-medium text-paid">{formatEuro(facture.subtotal)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Month-by-month for the selected year */}
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold tracking-tight">Détail {period.year}</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
                <th className="px-5 py-2.5 font-medium">Mois</th>
                <th className="px-5 py-2.5 text-right font-medium">Facturé</th>
                <th className="px-5 py-2.5 text-right font-medium">Encaissé</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {breakdown.map((row) => (
                <tr
                  key={row.month}
                  onClick={() => setPeriod({ year: period.year, month: row.month })}
                  className={`cursor-pointer transition-colors hover:bg-canvas ${row.month === period.month ? 'bg-canvas' : ''}`}
                >
                  <td className="px-5 py-2 capitalize">{MONTHS[row.month - 1]}</td>
                  <td className={`num px-5 py-2 text-right ${row.invoiced ? '' : 'text-faint'}`}>{formatEuro(row.invoiced)}</td>
                  <td className={`num px-5 py-2 text-right ${row.received ? 'text-paid' : 'text-faint'}`}>{formatEuro(row.received)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line-strong font-semibold">
                <td className="px-5 py-2.5">Total</td>
                <td className="num px-5 py-2.5 text-right">{formatEuro(yearSummary.invoiced)}</td>
                <td className="num px-5 py-2.5 text-right text-paid">{formatEuro(yearSummary.received)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      </div>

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
