import "./globals.css";
import Nav from "./components/Nav";

export const metadata = {
  title: "Bill Splitter",
  description: "Split a bill between friends",
};

// Runs before the page paints so there's no flash of the wrong theme.
// Uses the saved choice if there is one, otherwise the device setting.
const themeScript = `
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Nav />
        {children}
      </body>
    </html>
  );
}
