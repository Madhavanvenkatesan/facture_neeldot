import { NextRequest, NextResponse } from 'next/server';
import { loadFactures, createFacture, getStats } from '@/lib/db';

export async function GET() {
    try {
        const factures = loadFactures();
        const stats = getStats();
        return NextResponse.json({ factures, stats }, { status: 200 });
    } catch (error) {
        console.error('Error fetching factures:', error);
        return NextResponse.json({ error: 'Failed to fetch factures' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const newFacture = createFacture(body);
        return NextResponse.json(newFacture, { status: 201 });
    } catch (error) {
        console.error('Error creating facture:', error);
        return NextResponse.json({ error: 'Failed to create facture' }, { status: 500 });
    }
}
