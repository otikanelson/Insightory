// One place for the details that appear across the site.
export const SITE = {
  name: 'Rotara',
  // The Play Store listing still uses the old name.
  storeName: 'Insightory',
  playUrl: 'https://play.google.com/store/apps/details?id=com.son_the_nel.Inventory',
  githubUrl: 'https://github.com/otikanelson/Insightory',
  // Change this to an inbox you actually check before you deploy.
  email: 'support@rotara.app',
  author: 'Otika Nelson',
  authorRole: 'Junior mobile developer',
  authorUrl: 'https://www.linkedin.com/in/otika-somtochukwu-0318622b2/',
  description:
    'Rotara (Insightory on Google Play) is an inventory app for supermarkets and small shops. It keeps every batch in order of expiry, tells staff what to sell first and warns you before stock goes off.',
};

/**
 * What plays inside the phone in "See it in the app".
 * When your Jitter animation is ready, export it and put it in public/media/, then change this to:
 *   { type: 'video', src: '/media/rotara.mp4', poster: '/images/dashboard.jpeg' }   (Jitter → Export → MP4)
 *   { type: 'lottie', src: '/media/rotara.json' }                                  (Jitter → Export → Lottie)
 */
export const SHOWCASE:
  | { type: 'image'; src: string; alt: string }
  | { type: 'video'; src: string; poster?: string }
  | { type: 'lottie'; src: string } = {
  type: 'image',
  src: '/images/dashboard.jpeg',
  alt: 'The Rotara dashboard showing 18 products, 7 expiring soon and shortcuts to the FEFO queue',
};

/**
 * Screenshots of the admin web dashboard. Leave empty until it exists;
 * the site shows it as "in development" until then. Images go in public/images/.
 */
export const DASHBOARD_SHOTS: { src: string; alt: string }[] = [];
