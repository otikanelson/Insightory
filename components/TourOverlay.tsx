import { tourSteps, useTour } from "../context/TourContext";
import { TourSpotlight } from "./tour/TourSpotlight";

/** The staff tour, drawn over the app. */
export const TourOverlay: React.FC = () => {
  const { isTourActive, currentStep, nextStep, previousStep, skipTour } = useTour();
  return (
    <TourSpotlight
      steps={tourSteps}
      index={currentStep}
      active={isTourActive}
      onNext={nextStep}
      onBack={previousStep}
      onSkip={skipTour}
    />
  );
};
