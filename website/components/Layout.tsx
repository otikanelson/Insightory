import Head from 'next/head';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SITE } from '../lib/site';

type Props = { title?: string; description?: string; children: ReactNode };

export default function Layout({ title, description = SITE.description, children }: Props) {
  const fullTitle = title
    ? `${title} | ${SITE.name}`
    : `${SITE.name} (${SITE.storeName} on Google Play): inventory that sells oldest stock first`;

  return (
    <>
      <Head>
        <title>{fullTitle}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/images/Logo_Light.png" />
      </Head>

      <a className="skip" href="#main">Skip to content</a>

      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="brand" aria-label={`${SITE.name} home`}>
            <img src="/images/mark.png" alt="" width={30} height={30} />
            {SITE.name}
          </Link>
          <nav className="site-nav" aria-label="Main">
            <Link className="nav-link" href="/#what-it-does">What it does</Link>
            <Link className="nav-link" href="/#how-it-works">How it works</Link>
            <Link className="nav-link" href="/contact">Contact</Link>
            <a className="btn btn-primary btn-small" href={SITE.playUrl}>Get the app</a>
          </nav>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="site-footer">
        <div className="wrap">
          <p>
            © {new Date().getFullYear()} {SITE.name}. Made by{' '}
            <a href={SITE.authorUrl}>{SITE.author}</a>.
          </p>
          <nav aria-label="Footer">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}