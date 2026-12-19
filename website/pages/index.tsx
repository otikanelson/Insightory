import Layout from '../components/Layout';
import ShelfDemo from '../components/ShelfDemo';
import { SITE } from '../lib/site';

const SCREENS = [
  {
    img: '/images/scan.jpeg',
    alt: 'The barcode scanner screen',
    title: 'Scan stock in',
    text: 'Point your camera at a barcode. Rotara finds the product, and you add the batch number, quantity and expiry date.',
  },
  {
    img: '/images/alerts.jpeg',
    alt: 'Alerts listing bananas with 3 days left and milk with 5 days left',
    title: 'See what expires soon',
    text: 'Batches close to their date are flagged with the days left and a suggested discount, so you can sell them in time.',
  },
  {
    img: '/images/analytics.jpeg',
    alt: 'The statistics screen showing prediction accuracy',
    title: 'Know what to reorder',
    text: 'Rotara learns from your sales and forecasts demand for the next 7, 14 and 30 days.',
  },
  {
    img: '/images/settings.jpeg',
    alt: 'A staff profile showing the permissions they have',
    title: 'Give staff their own login',
    text: 'Staff sign in with a 4-digit PIN and only see what you allow: viewing stock, scanning, adding stock or recording sales.',
  },
];

const STEPS = [
  {
    title: 'Set up your store',
    text: 'Create your store and an admin PIN. Add your staff, or let them join your store from their own phones.',
  },
  {
    title: 'Scan stock as it arrives',
    text: 'Each delivery goes in as a batch with its own expiry date, so two loads of the same product are never mixed up.',
  },
  {
    title: 'Sell from the front of the queue',
    text: 'The FEFO queue shows which batch to sell next. When a sale is recorded, Rotara takes it from the oldest batch first.',
  },
];

const FIT = [
  { who: 'Supermarkets', why: 'Dairy, bread and packaged food, with hundreds of batches moving every week.' },
  { who: 'Pharmacies', why: 'Medicines must leave the shelf before their date, and every batch needs tracing.' },
  { who: 'Provision shops', why: 'Small stock, tight margins. One expired carton is money gone.' },
  { who: 'Restaurants and bakeries', why: 'Ingredients with short lives, used in the order they came in.' },
];

export default function Home() {
  return (
    <Layout>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Sell what expires first.</h1>
            <p className="hero-lede">
              Rotara keeps every batch you stock in order of expiry, tells your staff what to sell next, and
              warns you before anything goes off.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href={SITE.playUrl}>
                <PlayIcon /> Get it on Google Play
              </a>
            </div>
            <p className="store-note">
              For Android. On Google Play it’s still listed under its old name, {SITE.storeName}.
            </p>
          </div>
          <ShelfDemo />
        </div>
      </section>

      <section className="section" id="what-it-does">
        <div className="wrap">
          <div className="section-head">
            <h2>Everything in one app on your phone</h2>
            <p>No barcode gun, no computer. Rotara runs on the Android phones you and your staff already have.</p>
          </div>
          <ul className="screens">
            {SCREENS.map((s) => (
              <li className="screen" key={s.title}>
                <div className="screen-shot">
                  <img src={s.img} alt={s.alt} loading="lazy" width={576} height={1280} />
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="wrap">
          <div className="section-head">
            <h2>How it works</h2>
            <p>FEFO means first expired, first out. Rotara does the sorting so nobody has to check dates by hand.</p>
          </div>
          <ol className="steps">
            {STEPS.map((s) => (
              <li className="step" key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap fit">
          <div className="section-head">
            <h2>Built for shops that sell things with a date on them</h2>
          </div>
          <ul className="fit-list">
            {FIT.map((f) => (
              <li key={f.who}>
                <strong>{f.who}</strong>
                <span>{f.why}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="download" id="download">
        <div className="wrap">
          <div>
            <h2>Get Rotara on your Android phone</h2>
            <p>
              Search for <strong>{SITE.storeName}</strong> on Google Play, or use the button. An iPhone version isn’t
              available yet.
            </p>
          </div>
          <a className="btn btn-primary" href={SITE.playUrl}>
            <PlayIcon /> Get it on Google Play
          </a>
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