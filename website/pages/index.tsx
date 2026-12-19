import AppShowcase from '../components/AppShowcase';
import DotStamp from '../components/DotStamp';
import Layout from '../components/Layout';
import ShelfStory from '../components/ShelfStory';
import { DASHBOARD_SHOTS, SITE } from '../lib/site';

const FEATURES = [
  { title: 'Scan stock in', text: 'Point the camera at a barcode, then add the batch, quantity and expiry date.' },
  { title: 'FEFO queue', text: 'Every product’s batches, soonest expiry first, so staff always know what to sell next.' },
  { title: 'Expiry alerts', text: 'Batches close to their date are flagged with a suggested discount, before they become waste.' },
  { title: 'Sales from the oldest batch', text: 'Record a sale and Rotara takes it from the batch that expires first.' },
  { title: 'Demand forecasts', text: 'Predicted sales for the next 7, 14 and 30 days, learned from your own history.' },
  { title: 'Staff accounts', text: 'Staff sign in with a 4-digit PIN and only see what you allow.' },
];

const BUILD = [
  { part: 'App', how: 'React Native with Expo and Expo Router, written in TypeScript' },
  { part: 'Backend', how: 'Node.js and Express API on Vercel, with MongoDB' },
  { part: 'Forecasts', how: 'A TensorFlow.js LSTM model trained on each product’s sales, with a moving-average fallback for new products' },
  { part: 'Live updates', how: 'Socket.io, so a sale on one phone shows on every other phone in the store' },
  { part: 'This site', how: 'Next.js, with GSAP ScrollTrigger and Lenis for the scroll animation' },
];

const trialMail = `mailto:${SITE.email}?subject=${encodeURIComponent('Trying Rotara in my shop')}`;

export default function Home() {
  return (
    <Layout dark>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>Sell what expires first.</h1>
            <p className="hero-lede">
              Rotara is an inventory app for supermarkets and small shops. It keeps every batch in order of expiry,
              tells staff what to sell next, and warns you before anything goes off.
            </p>
            <div className="hero-actions">
              <a className="btn btn-light" href={SITE.playUrl}>
                <PlayIcon /> Get it on Google Play
              </a>
              <a className="btn btn-outline-light" href="#for-shops">
                Try it in your shop
              </a>
            </div>
            <p className="hero-note">
              Listed on Google Play as {SITE.storeName}. Designed and built by{' '}
              <a href={SITE.authorUrl}>{SITE.author}</a>.
            </p>
          </div>
          <DotStamp />
        </div>
        <a className="scroll-cue" href="#how-it-works">
          Scroll to see how it works
        </a>
      </section>

      <ShelfStory />

      <section className="section showcase" id="in-the-app">
        <div className="wrap showcase-grid">
          <div>
            <h2 className="section-title">All of it from a phone</h2>
            <p className="section-lede">
              No barcode gun and no computer. Rotara runs on the Android phones a shop’s staff already carry.
            </p>
            <ul className="features">
              {FEATURES.map((f) => (
                <li key={f.title}>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <AppShowcase />
        </div>
      </section>

      <section className="section dashboard">
        <div className="wrap">
          <h2 className="section-title">Next: the owner’s dashboard</h2>
          <p className="section-lede">
            A web dashboard where a store owner can see all their stock, sales and expiry risk on a bigger screen.
            {DASHBOARD_SHOTS.length === 0 && ' It’s being built now.'}
          </p>
          <div className="browser">
            <div className="browser-bar">
              <span />
              <span />
              <span />
            </div>
            {DASHBOARD_SHOTS.length > 0 ? (
              <div className="browser-shots">
                {DASHBOARD_SHOTS.map((s) => (
                  <img key={s.src} src={s.src} alt={s.alt} loading="lazy" />
                ))}
              </div>
            ) : (
              <div className="browser-wip" aria-label="Dashboard in development">
                <div className="wip-side" />
                <div className="wip-main">
                  <div className="wip-row">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="wip-chart" />
                  <div className="wip-lines">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <p className="wip-label">In development</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="pitch" id="for-shops">
        <div className="wrap pitch-grid">
          <div>
            <h2>Run a shop? Try Rotara in it.</h2>
            <p>
              Rotara is new, and the best way to make it better is to use it in real shops. If you run a supermarket,
              pharmacy or provision store, I’ll help you set it up, add your stock and train your staff. You tell me
              what works and what’s missing.
            </p>
          </div>
          <div className="pitch-actions">
            <a className="btn btn-light" href={trialMail}>
              Email me about a trial
            </a>
            <a className="btn btn-outline-light" href={SITE.playUrl}>
              <PlayIcon /> Download it yourself
            </a>
          </div>
        </div>
      </section>

      <section className="section" id="about">
        <div className="wrap about">
          <div className="about-text">
            <h2 className="section-title">About the project</h2>
            <p>
              Rotara started as the app for a student’s research project on expired stock in small shops. Goods that
              pass their date before they’re sold are money thrown away, and most small stores track dates by eye. The
              research needed a real app to test whether putting the oldest batch at the front, automatically, helps.
            </p>
            <p>
              I designed and built all of it: the mobile app, the backend and the forecasting model. It works today and
              it’s on Google Play. It hasn’t been run in a shop at scale yet, which is what the trial is for.
            </p>
            <p className="about-sign">
              {SITE.author}, {SITE.authorRole.toLowerCase()}. Find me on <a href={SITE.authorUrl}>LinkedIn</a> or{' '}
              <a href={SITE.githubUrl}>GitHub</a>.
            </p>
          </div>
          <div>
            <h3 className="build-title">How it’s built</h3>
            <dl className="build-list">
              {BUILD.map((b) => (
                <div key={b.part}>
                  <dt>{b.part}</dt>
                  <dd>{b.how}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </Layout>
  );
}

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4.2 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l9.3-9.7-9.3-9.7zm10.6 8.4 2.7-2.8L6.3 1.4c-.4-.2-.8-.3-1.1-.2l9.6 9.5zm0 2.6-9.6 9.5c.3.1.7 0 1.1-.2l11.2-6.5-2.7-2.8zm5.9-3.3-2.8-1.6-3 3.1 3 3.1 2.8-1.6c.9-.5.9-2.5 0-3z" />
    </svg>
  );
}
