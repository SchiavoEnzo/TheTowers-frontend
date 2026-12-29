import Head from "next/head";
import "../ui/tokens.css";
import "../ui/style.css";
import "../ui/dossier.css";
import "../ui/gothic.css";

export default function App({ Component, pageProps }) {
  return <>
    <Head>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>The Towers · Arquivo de campo</title>
      <link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" href="/fonts/cinzel-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="icon" type="image/png" sizes="32x32" href="/towers-icon-32.png" />
      <link rel="icon" type="image/png" sizes="192x192" href="/towers-icon-192.png" />
      <link rel="icon" type="image/svg+xml" sizes="any" href="/towers-icon.svg" />
      <link rel="apple-touch-icon" sizes="192x192" href="/towers-icon-192.png" />
      <link rel="manifest" href="/site.webmanifest" />
    </Head>
    <Component {...pageProps} />
  </>;
}
