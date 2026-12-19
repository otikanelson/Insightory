import Link from 'next/link';
import Layout from '../components/Layout';
import { SITE } from '../lib/site';

export default function Privacy() {
  const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
  return (
    <Layout title="Privacy policy" description={`How ${SITE.name} (${SITE.storeName}) collects and uses your data.`}>
      <article className="page">
        <div className="wrap">
          <h1>Privacy policy</h1>
          <p className="updated">Last updated: 19 December 2026</p>

          <div className="prose">
            <p>
              This policy covers {SITE.name}, the inventory app listed on Google Play as {SITE.storeName}, and this
              website.
            </p>

            <h2>1. Information we collect</h2>
            <p>We collect what you give us when you create an account, use the app or contact us. This includes:</p>
            <ul>
              <li>Your name and the PIN you use to sign in (stored so we can check it)</li>
              <li>Your business name and store details</li>
              <li>The product, batch, stock and sales data you enter</li>
              <li>Product photos you upload</li>
              <li>Basic usage and device information</li>
            </ul>

            <h2>2. How we use it</h2>
            <ul>
              <li>To run the app: show your stock, record sales and send alerts</li>
              <li>To work out demand forecasts from your own sales history</li>
              <li>To answer support requests</li>
              <li>To find and fix problems and prevent abuse</li>
            </ul>

            <h2>3. How your data is protected</h2>
            <p>
              Data travels between the app and our servers over an encrypted (HTTPS) connection. Each store’s data is
              kept separate, and staff only see the parts of it their permissions allow. We don’t sell your data or
              share it with other businesses.
            </p>

            <h2>4. How long we keep it</h2>
            <p>
              We keep your data while your account is active. You can delete your account from the app’s settings, or
              ask us to delete it and its data by emailing {mail}.
            </p>

            <h2>5. Services we use</h2>
            <p>
              We use outside services to run the app: cloud hosting for our servers and database, and an image service
              for product photos. They only process your data to provide those services to us.
            </p>

            <h2>6. Your rights</h2>
            <p>
              You can ask to see, correct or delete the personal data we hold about you. Email {mail} and we’ll respond
              within 30 days.
            </p>

            <h2>7. Changes to this policy</h2>
            <p>
              If we change this policy, we’ll update it here and change the date at the top. Using the app after a
              change means you accept the new version.
            </p>

            <h2>8. Contact</h2>
            <p>
              Questions about privacy? Email {mail} or see the <Link href="/contact">contact page</Link>.
            </p>
          </div>
        </div>
      </article>
    </Layout>
  );
}