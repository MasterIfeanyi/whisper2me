import "./globals.css";

const SITE_NAME = "whisper2me";
const SITE_TITLE = "whisper2me — Say something to a random stranger";
const SITE_DESCRIPTION =
  "Record a 20-second voice whisper for a random stranger. Heard once, gone forever.";
const OG_IMAGE_PATH = "/og-image.png";

const resolveSiteUrl = () => {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";

  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
};

const sharedSocialImage = {
  url: OG_IMAGE_PATH,
  width: 789,
  height: 637,
  type: "image/png",
  alt: "whisper2me — Listen and Whisper buttons",
};

export const metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "whisper2me",
    "anonymous voice message",
    "random stranger audio",
    "ephemeral voice",
    "voice whisper",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [sharedSocialImage],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [sharedSocialImage],
  },
};

const RootLayout = ({ children }) => (
  <html lang="en" className="h-full antialiased">
    <body className="min-h-full bg-zinc-950 font-sans text-zinc-100">
      {children}
    </body>
  </html>
);

export default RootLayout;
