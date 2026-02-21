import Script from "next/script";
import "./globals.css";

export const metadata = {
  title: "Basic React",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
        {children}
      </body>
    </html>
  );
}
