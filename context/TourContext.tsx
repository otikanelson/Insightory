import React, { createContext, useContext } from 'react';
import type { TourStep } from '../components/tour/TourSpotlight';
import { useTourController } from '../components/tour/useTourController';

// New key, so people who finished the old tour see this one once.
const TOUR_KEY = '@rotara_staff_tour_v2_done';
const HOME = '/';

interface TourContextType {
  isTourActive: boolean;
  currentStep: number;
  startTour: () => void;
  nextStep: () => void;
  previousStep: () => void;
  skipTour: () => void;
  completeTour: () => void;
  resetTour: () => void;
}

const TourContext = createContext<TourContextType | undefined>(undefined);

export const useTour = () => {
  const context = useContext(TourContext);
  if (!context) throw new Error('useTour must be used within TourProvider');
  return context;
};

/**
 * The staff tour. Every step is on the home screen: it points at the parts of the home screen
 * (tagged with useTourTarget) and at the tab bar, so it never has to move between screens.
 * Tabs: 0 Home, 1 Inventory, 2 Scan, 3 Add, 4 FEFO.
 */
export const tourSteps: TourStep[] = [
  {
    id: 'hero',
    screen: HOME,
    target: 'home.hero',
    title: 'Your day at a glance',
    body: 'What’s been sold today, and the quickest way to start a sale. Rotara always sells from the batch that expires first.',
  },
  {
    id: 'attention',
    screen: HOME,
    target: 'home.attention',
    title: 'What needs doing',
    body: 'Products that expire soon, have run out or are running low. Tap a line to see exactly which ones.',
  },
  {
    id: 'scan',
    screen: HOME,
    target: 'tab:2',
    title: 'Scan',
    body: 'Point the camera at a barcode to find a product, sell it, or add a delivery.',
  },
  {
    id: 'inventory',
    screen: HOME,
    target: 'tab:1',
    title: 'Inventory',
    body: 'Every product in the shop, how many there are, and when each batch expires.',
  },
  {
    id: 'add',
    screen: HOME,
    target: 'tab:3',
    title: 'Add stock',
    body: 'When a delivery arrives, add it here with how many came and the expiry date on the pack.',
  },
  {
    id: 'fefo',
    screen: HOME,
    target: 'tab:4',
    title: 'Sell these first',
    body: 'Batches in order of expiry. Put the ones at the top on the shelf first.',
  },
  {
    id: 'icons',
    screen: HOME,
    target: 'home.icons',
    title: 'Alerts, settings and you',
    body: 'The bell shows expiry alerts. Settings has your theme, your PIN, and this tour if you want it again.',
  },
  {
    id: 'done',
    screen: HOME,
    title: 'You’re ready',
    body: 'That’s all you need for a normal day. If you can’t find something, the shop owner may need to turn it on for you.',
  },
];

export const TourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tour = useTourController(TOUR_KEY, HOME, tourSteps);
  return <TourContext.Provider value={tour}>{children}</TourContext.Provider>;
};
