import Layout from '../components/Layout';
import { SITE } from '../lib/site';

export default function Contact() {
  return (
    <Layout title="Contact" description={`Get help with ${SITE.name} (${SITE.storeName}).`}>
      <article className="page">
        <div className="wrap">
          <h1>Contact</h1>
          <div className="prose">
            <p>
              For help with the app, a bug report, a feature idea or a question about your data, send an email. Include
              your store name and the phone you use, and a screenshot if something looks wrong.
            </p>
          </div>

          <div className="contact-card">
            <p className="email">
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </div>

          <div className="prose">
            <h2>Deleting your account</h2>
            <p>
              Admins can delete their store from Settings in the app. If you can’t sign in, email us from the address
              linked to your store with the subject “Delete my account”, and we’ll remove your account and its data.
            </p>
          </div>
        </div>
      </article>
    </Layout>
  );
}