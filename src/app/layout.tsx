import type { Metadata } from "next";
import { Inter, Epilogue, Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import ClientProviders from "@/components/ClientProviders";
import MobileNav from "@/components/MobileNav";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const epilogue = Epilogue({
  variable: "--font-epilogue",
  subsets: ["latin"],
  display: "swap",
});

const beVietnamPro = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TrackMate — Study Smart. Spend Smarter.",
    template: "%s | TrackMate",
  },
  description:
    "TrackMate is the all-in-one productivity platform for college students. Track study sessions, manage expenses, and connect with peers.",
  keywords: [
    "trackmate",
    "study tracker",
    "expense tracker",
    "college students",
    "productivity app",
    "student planner",
    "study sessions",
    "expense manager",
  ],
  authors: [{ name: "TrackMate" }],
  creator: "TrackMate",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://track-mate-webpage.vercel.app",
    siteName: "TrackMate",
    title: "TrackMate — Study Smart. Spend Smarter.",
    description:
      "TrackMate is the all-in-one productivity platform for college students. Track study sessions, manage expenses, and connect with peers.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TrackMate — Study Smart. Spend Smarter.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TrackMate — Study Smart. Spend Smarter.",
    description:
      "TrackMate is the all-in-one productivity platform for college students. Track study sessions, manage expenses, and connect with peers.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  metadataBase: new URL("https://track-mate-webpage.vercel.app"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${epilogue.variable} ${beVietnamPro.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/logo.svg" type="image/svg+xml" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <ClientProviders>{children}</ClientProviders>
        <MobileNav />
      </body>
    </html>
  );
}
