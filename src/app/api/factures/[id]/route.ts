import { NextRequest, NextResponse } from 'next/server';
import { getFacture, updateFacture, deleteFacture } from '@/lib/db';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const facture = getFacture(id);
        if (!facture) {
            return NextResponse.json({ error: 'Facture not found' }, { status: 404 });
        }
        return NextResponse.json(facture, { status: 200 });
    } catch (error) {
        console.error('Error fetching facture:', error);
        return NextResponse.json({ error: 'Failed to fetch facture' }, { status: 500 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const updated = updateFacture(id, body);
        if (!updated) {
            return NextResponse.json({ error: 'Facture not found' }, { status: 404 });
        }
        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error('Error updating facture:', error);
        return NextResponse.json({ error: 'Failed to update facture' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const success = deleteFacture(id);
        if (!success) {
            return NextResponse.json({ error: 'Facture not found' }, { status: 404 });
        }
        return NextResponse.json({ message: 'Facture deleted successfully' }, { status: 200 });
    } catch (error) {
        console.error('Error deleting facture:', error);
        return NextResponse.json({ error: 'Failed to delete facture' }, { status: 500 });
    }
}
