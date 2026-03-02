import fs from 'fs';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'factures.json');

export interface Service {
    description: string;
    quantity: number;
    rate: number;
}

export interface Facture {
    id: string;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    client: { billTo: string };
    services: Service[];
    notes: string;
    terms: string;
    amountPaid: number;
    subtotal: number;
    tax: number;
    balanceDue: number;
    createdAt: string;
    updatedAt: string;
    pdfFileName?: string;
}

// Ensure data directory exists
function ensureDataDir() {
    const dataDir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
}

// Load all factures from JSON file
export function loadFactures(): Facture[] {
    ensureDataDir();
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = fs.readFileSync(DATA_FILE, 'utf-8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Error loading factures:', error);
    }
    return [];
}

// Save factures to JSON file
function saveFactures(factures: Facture[]) {
    ensureDataDir();
    fs.writeFileSync(DATA_FILE, JSON.stringify(factures, null, 2));
}

// Get a single facture by ID
export function getFacture(id: string): Facture | null {
    const factures = loadFactures();
    return factures.find((f) => f.id === id) || null;
}

// Create a new facture
export function createFacture(data: Omit<Facture, 'id' | 'createdAt' | 'updatedAt'>): Facture {
    const factures = loadFactures();
    const newFacture: Facture = {
        ...data,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    factures.push(newFacture);
    saveFactures(factures);
    return newFacture;
}

// Update an existing facture
export function updateFacture(id: string, data: Partial<Omit<Facture, 'id' | 'createdAt'>>): Facture | null {
    const factures = loadFactures();
    const index = factures.findIndex((f) => f.id === id);
    if (index === -1) return null;

    factures[index] = {
        ...factures[index],
        ...data,
        updatedAt: new Date().toISOString(),
    };
    saveFactures(factures);
    return factures[index];
}

// Delete a facture
export function deleteFacture(id: string): boolean {
    const factures = loadFactures();
    const filtered = factures.filter((f) => f.id !== id);
    if (filtered.length === factures.length) return false;
    saveFactures(filtered);
    return true;
}

// Get statistics
export function getStats() {
    const factures = loadFactures();
    const totalFactures = factures.length;
    const totalAmount = factures.reduce((sum, f) => sum + f.subtotal, 0);
    const totalPaid = factures.reduce((sum, f) => sum + f.amountPaid, 0);

    return {
        totalFactures,
        totalAmount,
        totalPaid,
        totalDue: totalAmount - totalPaid,
    };
}
