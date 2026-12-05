import type { Metadata, Viewport } from "next";
import Script from "next/script";
import {
  Inter,
  Montserrat,
  Montserrat_Alternates,
  Open_Sans,
  Unbounded,
} from "next/font/google";
import "./globals.css";
import { OrderModalProvider } from "@/context/OrderModalContext";
import { BulkEnquiryProvider } from "@/context/BulkEnquiryContext";
import Preloader from "@/components/Preloader";
import GoogleAnalytics from "@/components/GoogleAnalytics";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-montserrat",
  display: "swap",
});

const montserratAlternates = Montserrat_Alternates({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-montserrat-alternates",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-open-sans",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-unbounded",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://promectools.in"),
  title: "Aquaforce® 1400 | Cordless. Powerful. Portable.",
  description:
    "Wash your car anywhere with the Aquaforce® 1400 - a powerful, battery-powered portable pressure washer. No cables, no power socket, no fixed setup needed.",
  verification: {
    google: "chwYmglPbeV2UvIMJ7y1GhjaKnfr8xfIUUIvRl5ekmI",
  },
  icons: {
    icon: [
      { url: "/aquaforceforautocare/images/favicon.ico" },
      { url: "/aquaforceforautocare/favicon.ico" },
    ],
    shortcut: "/aquaforceforautocare/images/favicon.ico",
    apple: "/aquaforceforautocare/images/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${inter.variable} ${montserrat.variable} ${montserratAlternates.variable} ${openSans.variable} ${unbounded.variable}`}
    >
      <head>
        {/* Google tag (gtag.js) - GTM-W9LLLTN9 */}
        <Script
          id="google-tag-manager-js"
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-W9LLLTN9"
        />
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
            `,
          }}
        />
        {/* Meta Pixel Code */}
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '1598152518363621');
              fbq('track', 'PageView');
            `,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1598152518363621&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        {/* Google Analytics 4 (GA4) */}
        <GoogleAnalytics />
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes preloader-slide {
            0% { transform: translateX(-10%); }
            50% { transform: translateX(130%); }
            100% { transform: translateX(290%); }
          }
          @keyframes preloader-failsafe {
            0%, 82% { opacity: 1; visibility: visible; pointer-events: auto; }
            100% { opacity: 0; visibility: hidden; pointer-events: none; }
          }
          #promec-preloader {
            animation: preloader-failsafe 3.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          html.promec-preloader-done #promec-preloader {
            opacity: 0 !important;
            visibility: hidden !important;
            pointer-events: none !important;
            transition: opacity 450ms cubic-bezier(0.16, 1, 0.3, 1), visibility 450ms ease;
          }
          html.promec-preloader-done,
          html.promec-preloader-done body {
            overflow: auto !important;
          }
        ` }} />
      </head>
      <body className="antialiased font-sans">
        <Preloader />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                function dismiss(){
                  document.documentElement.classList.add('promec-preloader-done');
                }
                if(document.readyState==='interactive'||document.readyState==='complete'){
                  setTimeout(dismiss,900);
                }else{
                  document.addEventListener('DOMContentLoaded',function(){setTimeout(dismiss,900);},{once:true});
                }
                setTimeout(dismiss,2200);
              })();
            `,
          }}
        />
        <OrderModalProvider>
          <BulkEnquiryProvider>{children}</BulkEnquiryProvider>
        </OrderModalProvider>
      </body>
    </html>
  );
}
