import type { DiagnosticTest } from '../types';

export const CUSTOM_TEST_PREFIX = 'CUSTOM::';

export interface ResolvedDiagnosticItem {
  id: string;
  code: string;
  name: string;
  category: string;
  sampleType: string;
  price: number;
  isCustom: boolean;
}

/**
 * Builds a self-contained ID for manually entered diagnostic tests so name and price
 * persist cleanly across appointments, patient cards, invoices, samples, and Supabase.
 */
export function buildCustomTestId(name: string, price: number): string {
  const safeName = encodeURIComponent(name.trim());
  const safePrice = Math.max(0, Number(price) || 0);
  const uid = Math.random().toString(36).slice(2, 7);
  return `${CUSTOM_TEST_PREFIX}${safeName}::${safePrice}::${uid}`;
}

export function isCustomTestId(value?: string): boolean {
  return Boolean(value && value.startsWith(CUSTOM_TEST_PREFIX));
}

/**
 * Resolves a Master Catalog test ID/code/name or a self-contained CUSTOM:: test ID.
 */
export function resolveDiagnosticTestItem(
  idOrName: string,
  tests: DiagnosticTest[] = []
): ResolvedDiagnosticItem {
  if (idOrName.startsWith(CUSTOM_TEST_PREFIX)) {
    const parts = idOrName.slice(CUSTOM_TEST_PREFIX.length).split('::');
    let decodedName = parts[0] || 'Custom Diagnostic Test';
    try {
      decodedName = decodeURIComponent(decodedName);
    } catch {
      // Keep raw string if malformed URI sequence
    }
    const parsedPrice = Math.max(0, Number(parts[1]) || 0);
    return {
      id: idOrName,
      code: 'MANUAL',
      name: decodedName,
      category: 'Manual Investigation',
      sampleType: 'Specimen',
      price: parsedPrice,
      isCustom: true
    };
  }

  const normalized = idOrName.trim().toLowerCase();
  const found = tests.find(
    t =>
      t.id === idOrName ||
      t.code === idOrName ||
      t.name.trim().toLowerCase() === normalized
  );

  if (found) {
    return {
      id: found.id,
      code: found.code,
      name: found.name,
      category: found.category,
      sampleType: found.sampleType,
      price: found.price,
      isCustom: false
    };
  }

  return {
    id: idOrName,
    code: 'DIAG',
    name: idOrName,
    category: 'Diagnostic Investigation',
    sampleType: 'Specimen',
    price: 0,
    isCustom: false
  };
}
