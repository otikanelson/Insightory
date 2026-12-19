import Link from 'next/link';
import Layout from '../components/Layout';
import { SITE } from '../lib/site';

export default function Terms() {
  const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
  return (
    <Layout title="Terms of service" description={`The terms for using ${SITE.name} (${SITE.storeName}).`}>
      <article className="page">
        <div className="wrap">
          <h1>Terms of service</h1>
          <p className="updated">Last updated: 19 December 2026</p>

          <div className="prose">
            <h2>1. Accepting these terms</h2>
            <p>
              By downloading, installing or using {SITE.name} (listed on Google Play as {SITE.storeName}), you agree
              to these terms. If you don’t agree, don’t use the app.
            </p>

            <h2>2. Using the app</h2>
            <p>You may only use the app lawfully. You agree not to:</p>
            <ul>
              <li>Break any law or regulation while using it</li>
              <li>Try to get into accounts, stores or parts of the service you don’t have access to</li>
              <li>Upload harmful, offensive or disruptive content</li>
              <li>Reverse engineer the app or try to extract its source code</li>
            </ul>

            <h2>3. Your account</h2>
            <p>
              Keep your PINs private. You’re responsible for what happens under your account and your store. If you
              think someone else has access, change your PIN and email {mail} straight away.
            </p>

            <h2>4. Your data</h2>
            <p>
              The stock and sales data you enter is yours. Our <Link href="/privacy">privacy policy</Link> explains how
              we handle it.
            </p>

            <h2>5. Ownership</h2>
            <p>
              The app, its design and the {SITE.name} name and logo belong to us. You may not use them for another
              product without written permission.
            </p>

            <h2>6. Paid features</h2>
            <p>
              Some features may require a paid subscription in future. Any prices and billing terms will be shown in
              the app before you pay.
            </p>

            <h2>7. Limitation of liability</h2>
            <p>
              Forecasts and alerts are there to help your decisions, not replace them. As far as the law allows, we
              aren’t liable for indirect losses, including lost profit, stock or data, from using the app.
            </p>

            <h2>8. Ending your use</h2>
            <p>
              You can stop using the app and delete your account at any time. We may suspend accounts that break these
              terms or put other users at risk.
            </p>

            <h2>9. Changes to these terms</h2>
            <p>
              If we change these terms, we’ll update them here and change the date at the top. Using the app after a
              change means you accept the new version.
            </p>

            <h2>10. Contact</h2>
            <p>
              Questions about these terms? Email {mail} or see the <Link href="/contact">contact page</Link>.
            </p>
          </div>
        </div>
      </article>
    </Layout>
  );
}