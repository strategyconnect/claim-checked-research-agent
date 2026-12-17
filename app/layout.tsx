import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Claim-checked research agent",
  description: "Answers a question, then checks each factual claim with Webcite before showing it.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
