import Link from 'next/link';
import Layout from '../components/Layout';

export default function NotFound() {
  return (
    <Layout title="Page not found">
      <article className="page">
        <div className="wrap">
          <h1>This page doesn’t exist</h1>
          <div className="prose">
            <p>
              The link may be old or mistyped. <Link href="/">Go to the home page</Link>.
            </p>
          </div>
        </div>
      </article>
    </Layout>
  );
}