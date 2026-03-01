import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Joepardy Belephant",
  description: "Multiplayer Jeopardy + White Elephant browser game",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

