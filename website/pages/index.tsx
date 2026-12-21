import AppShowcase from '../components/AppShowcase';
import DemoFrame from '../components/DemoFrame';
import DotStamp from '../components/DotStamp';
import Layout from '../components/Layout';
import ShelfStrip from '../components/ShelfStrip';
import { DASHBOARD_DEMOS, SITE } from '../lib/site';

const FEATURES = [
  { title: 'Scan stock in', text: 'Point the camera at a barcode, then add the batch, quantity and expiry date.' },
  { title: 'Sell from the home screen', text: 'Start a sale in one tap. It always comes out of the batch that expires first.' },
  { title: 'Expiry alerts', text: 'Batches close to their date are flagged with a suggested discount, before they become waste.' },
  { title: 'FEFO queue', text: 'Every product’s batches in order, soonest expiry first, so staff know what to put out next.' },
  { title: 'Demand forecasts', text: 'Expected sales for the coming days, learned from your own shop’s history.' },
  { title: 'Staff accounts', text: 'Staff join with your shop code, you let them in, and they only see what you allow.' },
];

const BUILD = [
  { part: 'App', how: 'React Native with Expo and Expo Router, written in TypeScript' },
  { part: 'Backend', how: 'Node.js and Express API on Vercel, with MongoDB. Every shop’s data is kept separate.' },
  { part: 'Forecasts', how: 'A TensorFlow.js LSTM model trained on each product’s sales, with a moving-average fallback for new products' },
  { part: 'Dashboard', how: 'Next.js, deployed on its own and using the same API as the app' },
  { part: 'This site', how: 'Next.js, with GSAP for the animation' },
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
      </section>

      <section className="section how" id="how-it-works" aria-labelledby="how-title">
        <div className="wrap">
          <h2 className="section-title" id="how-title">
            How Rotara runs a shelf
          </h2>
          <p className="section-lede">
            Most small shops check dates by eye, so new stock often sells first while the oldest goes off at the back.
            Here are the same four products at three moments.
          </p>
          <ShelfStrip />
        </div>
      </section>

      <section className="section showcase" id="in-the-app">
        <div className="wrap showcase-grid">
          <div>
            <h2 className="section-title">Your staff run it from their phones</h2>
            <p className="section-lede">
              No barcode gun and no computer at the counter. Rotara runs on the Android phones a shop’s staff already
              carry.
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

      <section className="dash" id="dashboard" aria-labelledby="dash-title">
        <div className="wrap">
          <div className="dash-head">
            <div>
              <h2 className="section-title" id="dash-title">
                You see all of it from a computer
              </h2>
              <p className="section-lede">
                The owner’s dashboard shows what happens in the app across your whole shop: every sale, every batch
                close to its date, and who did what. Sign in with your shop code and your owner PIN.
              </p>
            </div>
            <a className="btn btn-light" href={SITE.dashboardUrl}>
              Open the dashboard
            </a>
          </div>

          {DASHBOARD_DEMOS.map((d, i) => (
            <article className={`demo${i % 2 ? ' is-flipped' : ''}`} key={d.id} aria-labelledby={`demo-${d.id}`}>
              <DemoFrame demo={d} />
              <div className="demo-copy">
                <h3 id={`demo-${d.id}`}>{d.title}</h3>
                <p>{d.text}</p>
                <ul className="demo-points">
                  {d.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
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
              I designed and built all of it: the mobile app, the owner’s dashboard, the backend and the forecasting
              model. It works today and it’s on Google Play. It hasn’t been run in a shop at scale yet, which is what
              the trial is for.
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
