import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { KeycloakAuthProvider } from "@/lib/keycloak/context";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "IMS Mirai | Inventory Management System",
  description: "Advanced inventory management for modern teams",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-screen bg-background font-sans antialiased`}
      >
        <KeycloakAuthProvider>
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </KeycloakAuthProvider>
      </body>
    </html>
  );
}
