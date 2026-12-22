import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "HOLY CONVOCATION 2027 | Zion Prayer House, Dallas",
    template: "%s | Zion Prayer House",
  },
  description:
    "Register for HOLY CONVOCATION 2027 — May 27–31, 2027, Allen, Texas, USA. Hosted by Zion Prayer House, Dallas.",
  keywords: ["holy convocation 2027", "zion prayer house", "irving texas", "christian conference"],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Zion Prayer House",
    title: "HOLY CONVOCATION 2027 | Zion Prayer House",
    description: "May 27–31, 2027 · Allen, Texas, USA",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Source+Sans+Pro:ital,wght@0,300;0,400;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
