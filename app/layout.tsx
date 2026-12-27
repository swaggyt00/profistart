import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./styles.css";
export const metadata: Metadata = {
  title: "ProfiStart — учебный кабинет",
  description:
    "Практика для студентов экономических специальностей. Учебная версия.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
