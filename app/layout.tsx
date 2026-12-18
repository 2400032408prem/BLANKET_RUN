import "./globals.css";
export const metadata = {
  title: "Blanket Run · Delhi winter drive",
  description:
    "Match winter donations with nearby shelters and coordinate volunteer deliveries across Delhi.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
