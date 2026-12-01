import "./globals.css";

export const metadata = {
  title: "Bill Splitter",
  description: "Split a bill between friends",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
