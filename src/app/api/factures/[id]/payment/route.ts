import { NextRequest, NextResponse } from 'next/server';
import { isValidDate, markPaid, markUnpaid } from '@/lib/db';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { date } = await request.json();
        if (!isValidDate(date)) {
            return NextResponse.json({ error: 'Date invalide' }, { status: 400 });
        }
        const updated = markPaid(id, date);
        if (!updated) {
            return NextResponse.json({ error: 'Facture not found' }, { status: 404 });
        }
        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error('Error marking facture paid:', error);
        return NextResponse.json({ error: 'Failed to mark facture paid' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const updated = markUnpaid(id);
        if (!updated) {
            return NextResponse.json({ error: 'Facture not found' }, { status: 404 });
        }
        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error('Error cancelling payment:', error);
        return NextResponse.json({ error: 'Failed to cancel payment' }, { status: 500 });
    }
}
