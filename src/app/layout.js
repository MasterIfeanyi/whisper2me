import "./globals.css";

export const metadata = {
  title: "whisper2me",
  description:
    "Record a 20-second voice whisper for a random stranger. Heard once, then deleted forever.",
};

const RootLayout = ({ children }) => (
  <html lang="en" className="h-full antialiased">
    <body className="min-h-full bg-zinc-950 font-sans text-zinc-100">
      {children}
    </body>
  </html>
);

export default RootLayout;
