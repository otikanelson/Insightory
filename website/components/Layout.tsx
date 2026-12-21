import Head from 'next/head';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SITE } from '../lib/site';

type Props = { title?: string; description?: string; dark?: boolean; children: ReactNode };

export default function Layout({ title, description = SITE.description, dark = false, children }: Props) {
  const fullTitle = title
    ? `${title} | ${SITE.name}`
    : `${SITE.name} (${SITE.storeName}): inventory that sells the oldest stock first`;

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

      <header className={`site-header${dark ? ' is-dark' : ''}`}>
        <div className="wrap">
          <Link href="/" className="brand" aria-label={`${SITE.name} home`}>
            <img src={dark ? '/images/mark_dark.png' : '/images/mark.png'} alt="" width={30} height={30} />
            {SITE.name}
          </Link>
          <nav className="site-nav" aria-label="Main">
            <Link className="nav-link" href="/#how-it-works">How it works</Link>
            <Link className="nav-link" href="/#dashboard">Dashboard</Link>
            <Link className="nav-link" href="/#for-shops">For shops</Link>
            <Link className="nav-link" href="/#about">About</Link>
            <a className="btn btn-primary btn-small" href={SITE.playUrl}>Get the app</a>
          </nav>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="site-footer">
        <div className="wrap">
          <p>
            Designed and built by <a href={'https://nelsonotika.vercel.app/'}>{SITE.author}</a>, {SITE.authorRole.toLowerCase()}.
          </p>
          <nav aria-label="Footer">
            <a href={SITE.githubUrl}>GitHub</a>
            <a href={SITE.authorUrl}>LinkedIn</a>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
