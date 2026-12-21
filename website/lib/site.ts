// One place for the details that appear across the site.
export const SITE = {
  name: 'Rotara',
  // The Play Store listing still uses the old name.
  storeName: 'Insightory',
  playUrl: 'https://play.google.com/store/apps/details?id=com.son_the_nel.Inventory',
  githubUrl: 'https://github.com/otikanelson/Insightory',
  // The owner's dashboard. Put its Vercel address here once it's deployed.
  dashboardUrl: 'https://rotara-admin.vercel.app/',
  // Change this to an inbox you actually check before you deploy.
  email: 'otikanelson29@gmail.com',
  author: 'Otika Nelson',
  authorRole: 'Junior mobile developer',
  authorUrl: 'https://www.linkedin.com/in/otika-somtochukwu-0318622b2/',
  description:
    'Rotara (Insightory on Google Play) is an inventory app for supermarkets and small shops. It keeps every batch in order of expiry, tells staff what to sell first and warns you before stock goes off. Owners see everything from a web dashboard.',
};

/**
 * What plays inside the phone in the app section.
 * When a Jitter animation is ready, export it and put it in public/media/, then change this to:
 *   { type: 'video', src: '/media/rotara.mp4', poster: '/images/app-home.jpeg' }   (Jitter → Export → MP4)
 *   { type: 'lottie', src: '/media/rotara.json' }                                  (Jitter → Export → Lottie)
 */
export const SHOWCASE:
  | { type: 'image'; src: string; alt: string }
  | { type: 'video'; src: string; poster?: string }
  | { type: 'lottie'; src: string } = {
  type: 'image',
  src: '/images/app-home.jpeg',
  alt: 'The Rotara home screen: ₦9,800 sold today, a Start a sale button, and a list of products that need attention',
};

/**
 * The two dashboard demos.
 *
 * `video` plays in the browser frame (muted, looping). The videos live in public/media/.
 * `poster` shows until the video has loaded, and if the browser can't play it.
 * `href` is only used when there's no `video`: it's where the "Watch the demo" button goes.
 */
export type DashboardDemo = {
  id: string;
  title: string;
  text: string;
  points: string[];
  poster: string;
  alt: string;
  href: string;
  video?: string;
  /** Shown in the browser frame's address bar. */
  page: string;
};

export const DASHBOARD_DEMOS: DashboardDemo[] = [
  {
    id: 'numbers',
    title: 'Every number on one screen',
    text: 'Sales per day, best sellers and the week ahead, with the same figures as the app. As you scroll, the sidebar follows you, so you always know which part of the report you’re reading.',
    points: ['Sales over 7, 30 or 90 days', 'Which products are likely to expire before they sell', 'What needs your attention today'],
    poster: '/images/dashboard/overview.jpg',
    alt: 'The dashboard overview: today’s sales, a 30-day sales chart, a list of things that need attention, recent activity and best sellers',
    href: '#',
    video: '/media/overview.mp4',
    page: 'Overview',
  },
  {
    id: 'staff',
    title: 'See what your staff did',
    text: 'Every sale, delivery, price change and sign-in is recorded with the name of whoever did it. Open anyone to see what they sold this month, and switch off what they shouldn’t be doing.',
    points: ['Activity by person, or by kind of change', 'Let new staff in when they use your shop code', 'Choose what each person can do'],
    poster: '/images/dashboard/staff.jpg',
    alt: 'A staff member’s page on the dashboard: what they sold, a chart of sales per day and a list of their recent activity',
    href: '#',
    video: '/media/team.mp4',
    page: 'Team',
  },
];