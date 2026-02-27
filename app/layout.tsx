import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Legal Matter AI Workflow | Harrison Dudley-Rode",
  description: "3-stage AI pipeline: parse legal matters into structured data, analyze strategy, generate client updates and billing narratives in parallel.",
  openGraph: {
    title: "Legal Matter AI Workflow",
    description: "Autonomous 3-stage AI pipeline for legal matter processing",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
