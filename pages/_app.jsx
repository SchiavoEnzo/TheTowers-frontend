import Head from "next/head";
import "../ui/style.css";
import "../ui/dossier.css";

export default function App({ Component, pageProps }) {
  return <>
    <Head>
      <link rel="icon" type="image/png" sizes="32x32" href="/towers-icon-32.png" />
      <link rel="icon" type="image/png" sizes="192x192" href="/towers-icon-192.png" />
      <link rel="icon" type="image/svg+xml" sizes="any" href="/towers-icon.svg" />
      <link rel="apple-touch-icon" sizes="192x192" href="/towers-icon-192.png" />
      <link rel="manifest" href="/site.webmanifest" />
    </Head>
    <Component {...pageProps} />
  </>;
}
