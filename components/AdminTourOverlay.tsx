import { adminTourSteps, useAdminTour } from "../context/AdminTourContext";
import { TourSpotlight } from "./tour/TourSpotlight";

/** The owner tour, drawn over the owner's screens. */
export const AdminTourOverlay: React.FC = () => {
  const { isTourActive, currentStep, nextStep, previousStep, skipTour } = useAdminTour();
  return (
    <TourSpotlight
      steps={adminTourSteps}
      index={currentStep}
      active={isTourActive}
      onNext={nextStep}
      onBack={previousStep}
      onSkip={skipTour}
    />
  );
};
