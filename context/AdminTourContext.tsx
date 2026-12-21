import React, { createContext, useContext } from 'react';
import type { TourStep } from '../components/tour/TourSpotlight';
import { useTourController } from '../components/tour/useTourController';

// New key, so owners who finished the old tour see this one once.
const ADMIN_TOUR_KEY = '@rotara_owner_tour_v2_done';
const HOME = '/admin/sales';

interface AdminTourContextType {
  isTourActive: boolean;
  currentStep: number;
  startTour: () => void;
  nextStep: () => void;
  previousStep: () => void;
  skipTour: () => void;
  completeTour: () => void;
  resetTour: () => void;
}

const AdminTourContext = createContext<AdminTourContextType | undefined>(undefined);

export const useAdminTour = () => {
  const context = useContext(AdminTourContext);
  if (!context) throw new Error('useAdminTour must be used within AdminTourProvider');
  return context;
};

/**
 * The owner tour. Every step is on the owner's home screen: it points at parts of that screen
 * (tagged with useTourTarget) and at the tab bar.
 * Tabs: 0 Home, 1 Inventory, 2 Scan, 3 Add, 4 Stats.
 */
export const adminTourSteps: TourStep[] = [
  {
    id: 'hero',
    screen: HOME,
    target: 'admin.hero',
    title: 'How the shop is selling',
    body: 'Today’s sales, with this week and this month underneath. It updates as your staff sell.',
  },
  {
    id: 'attention',
    screen: HOME,
    target: 'admin.attention',
    title: 'What needs you',
    body: 'Batches close to their date, empty shelves, low stock, and people waiting to join. Tap a line to deal with it.',
  },
  {
    id: 'sell',
    screen: HOME,
    target: 'admin.sell',
    title: 'Sell from here too',
    body: 'Your staff sell from their phones, but you can make a sale yourself with this button.',
  },
  {
    id: 'stats',
    screen: HOME,
    target: 'tab:4',
    title: 'Stats',
    body: 'Sales over time, best sellers, and which products are likely to expire before they sell.',
  },
  {
    id: 'inventory',
    screen: HOME,
    target: 'tab:1',
    title: 'Inventory',
    body: 'Every product and batch. Open one to change its price, put it on discount or remove a batch.',
  },
  {
    id: 'scan',
    screen: HOME,
    target: 'tab:2',
    title: 'Scan',
    body: 'Scan a barcode to look a product up, or to add a delivery straight away.',
  },
  {
    id: 'settings',
    screen: HOME,
    target: 'admin.settings',
    title: 'Your team and shop',
    body: 'Share your shop code, let new staff in, choose what each person can do, and set when expiry alerts start.',
  },
  {
    id: 'done',
    screen: HOME,
    title: 'Want the bigger picture?',
    body: 'Open the Rotara dashboard on a computer and sign in with your shop code and owner PIN. It has the full charts and everything your staff have done.',
  },
];

export const AdminTourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tour = useTourController(ADMIN_TOUR_KEY, HOME, adminTourSteps);
  return <AdminTourContext.Provider value={tour}>{children}</AdminTourContext.Provider>;
};
