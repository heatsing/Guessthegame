import Script from "next/script";

const containerId = "GTM-T9CH32PH";

export function GoogleTagManager() {
  return (
    <>
      <script
        id="gtm-init"
        dangerouslySetInnerHTML={{ __html: `
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          gtag('js', new Date());
          window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
        ` }}
      />
      <Script
        id="gtm-container"
        src={`https://www.googletagmanager.com/gtm.js?id=${containerId}`}
        strategy="afterInteractive"
        async
      />
    </>
  );
}

export function GoogleTagManagerNoScript() {
  return (
    <noscript>
      <iframe
        title="Google Tag Manager"
        src={`https://www.googletagmanager.com/ns.html?id=${containerId}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
      />
    </noscript>
  );
}
