import "./globals.css";

export const metadata = {
  title: "MUDZI",
  description: "A modern, private place to stay connected."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
