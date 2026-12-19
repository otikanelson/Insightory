import type { AppProps } from 'next/app';
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/700.css';
import '@fontsource/doto/900.css';
import SmoothScroll from '../components/SmoothScroll';
import '../styles/globals.css';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <SmoothScroll />
      <Component {...pageProps} />
    </>
  );
}
