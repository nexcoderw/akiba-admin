"use client";

import { Outfit } from "next/font/google";
import { ErrorPage } from "@/components/shared/error-page";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export default function GlobalError() {
  return (
    <html lang="en" className={outfit.variable}>
      <body>
        <title>Something went wrong · Akiba</title>
        <ErrorPage status={500} />
      </body>
    </html>
  );
}
