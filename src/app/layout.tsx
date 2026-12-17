import type { Metadata } from "next";
import { JetBrains_Mono, Outfit } from "next/font/google";
import { AppProvider } from "@/context/AppContext";
import { DemoRoleSwitcher } from "@/components/DemoRoleSwitcher";
import { MobileKeyboardGuard } from "@/components/shared/MobileKeyboardGuard";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KiloApp — Plataforma de Entrenamiento Personalizado",
  description:
    "SaaS B2B multi-entrenador para gestión de alumnos, rutinas y registro móvil de entrenamientos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${outfit.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-screen bg-[#0A0C0A] text-[#F7F9F5]">
        <AppProvider>
          <MobileKeyboardGuard />
          {children}
          <DemoRoleSwitcher />
        </AppProvider>
      </body>
    </html>
  );
}
