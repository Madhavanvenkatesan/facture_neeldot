'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
    { href: '/', label: 'Tableau de bord' },
    { href: '/factures', label: 'Factures' },
];

export default function Nav() {
    const pathname = usePathname();

    return (
        <header className="no-print sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
                <Link href="/" className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 place-items-center rounded-md bg-ink text-[11px] font-semibold text-canvas">
                        F
                    </span>
                    <span className="text-sm font-semibold tracking-tight">Factures</span>
                </Link>

                <nav className="hidden items-center gap-1 sm:flex">
                    {links.map((link) => {
                        const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${active ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)]' : 'text-muted hover:text-ink'
                                    }`}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>

                <Link href="/factures/facture" className="btn btn-primary btn-sm ml-auto">
                    Nouvelle facture
                </Link>
            </div>
        </header>
    );
}
