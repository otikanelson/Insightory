import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type ShopKind = 'groceries' | 'medicines' | 'fresh' | 'drinks' | 'other';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const SHOP_KINDS: { id: ShopKind; label: string; icon: IconName }[] = [
  { id: 'groceries', label: 'Groceries and provisions', icon: 'basket-outline' },
  { id: 'medicines', label: 'Medicines', icon: 'medkit-outline' },
  { id: 'fresh', label: 'Bread and fresh food', icon: 'nutrition-outline' },
  { id: 'drinks', label: 'Drinks', icon: 'water-outline' },
  { id: 'other', label: 'Something else', icon: 'cube-outline' },
];

export type Thresholds = { critical: number; highUrgency: number; earlyWarning: number };

// How many days before expiry each kind of shop should hear about it.
// These match the backend's AlertSettings fields (critical < highUrgency < earlyWarning).
const PRESETS: Record<ShopKind, Thresholds> = {
  groceries: { critical: 7, highUrgency: 14, earlyWarning: 30 },
  medicines: { critical: 30, highUrgency: 60, earlyWarning: 90 },
  fresh: { critical: 2, highUrgency: 4, earlyWarning: 7 },
  drinks: { critical: 14, highUrgency: 30, earlyWarning: 60 },
  other: { critical: 7, highUrgency: 14, earlyWarning: 30 },
};

/** For a shop that sells several kinds of goods, warn as early as the most cautious one needs. */
export function thresholdsFor(kinds: ShopKind[]): Thresholds {
  const list = kinds.length ? kinds : (['other'] as ShopKind[]);
  return list.reduce<Thresholds>(
    (acc, k) => ({
      critical: Math.max(acc.critical, PRESETS[k].critical),
      highUrgency: Math.max(acc.highUrgency, PRESETS[k].highUrgency),
      earlyWarning: Math.max(acc.earlyWarning, PRESETS[k].earlyWarning),
    }),
    { critical: 0, highUrgency: 0, earlyWarning: 0 }
  );
}

export type DemoItem = { id: string; name: string; batch: string; days: number };

// Three products per kind of shop, listed in the order they "arrived".
const DEMO: Record<ShopKind, DemoItem[]> = {
  groceries: [
    { id: 'a', name: 'Evaporated milk, 160g', batch: 'B-1187', days: 210 },
    { id: 'b', name: 'Sliced bread, 600g', batch: 'B-2291', days: 3 },
    { id: 'c', name: 'Instant noodles, 70g', batch: 'B-0934', days: 95 },
  ],
  medicines: [
    { id: 'a', name: 'Vitamin C 1000mg', batch: 'B-7710', days: 300 },
    { id: 'b', name: 'Paracetamol 500mg', batch: 'B-0412', days: 21 },
    { id: 'c', name: 'Cough syrup, 100ml', batch: 'B-5530', days: 140 },
  ],
  fresh: [
    { id: 'a', name: 'Meat pie', batch: 'B-0219', days: 4 },
    { id: 'b', name: 'Plain yoghurt, 500ml', batch: 'B-3310', days: 2 },
    { id: 'c', name: 'Butter bread', batch: 'B-0220', days: 5 },
  ],
  drinks: [
    { id: 'a', name: 'Malt drink, 33cl', batch: 'B-4402', days: 180 },
    { id: 'b', name: 'Orange juice, 1L', batch: 'B-6618', days: 12 },
    { id: 'c', name: 'Table water, 75cl', batch: 'B-9001', days: 365 },
  ],
  other: [
    { id: 'a', name: 'Hand cream, 200ml', batch: 'B-3020', days: 400 },
    { id: 'b', name: 'Baby formula, 400g', batch: 'B-1145', days: 20 },
    { id: 'c', name: 'Batteries, AA', batch: 'B-7782', days: 700 },
  ],
};

export function demoItemsFor(kinds: ShopKind[]): DemoItem[] {
  return DEMO[kinds[0] ?? 'groceries'];
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name.trim();
}