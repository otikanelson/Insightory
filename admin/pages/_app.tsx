import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Tour } from "@/components/Tour";
import { AuthProvider, useAuth } from "@/lib/auth";
import { TourProvider } from "@/lib/tour";

function Gate({ Component, pageProps, router }: AppProps) {
  const { user, ready } = useAuth();
  // Nothing renders until we know who's signed in; the provider handles redirects.
  if (!ready) return null;
  if (!user && router.pathname !== "/signin") return null;
  return (
    <>
      <Component {...pageProps} />
      {user ? <Tour /> : null}
    </>
  );
}

export default function App(props: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <link rel="icon" href="/mark.png" />
      </Head>
      <AuthProvider>
        <TourProvider>
          <Gate {...props} />
        </TourProvider>
      </AuthProvider>
    </>
  );
}
