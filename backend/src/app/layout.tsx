import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'edLive - Debate Command Center',
  description: 'Ekosistem Pembelajaran Publik Berbasis Konflik Gagasan',
  keywords: 'debate, live, public discussion, education',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="bg-slate-50 min-h-screen">
        {children}
      </body>
    </html>
  );
}