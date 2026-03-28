import type { Metadata } from 'next';
import ClientLayout from '@/components/ClientLayout';
import './globals.css';

export const metadata: Metadata = {
  title: 'DriveToken — Токенизация автопарка такси на Solana',
  description:
    'Инвестируйте в долевое владение автомобилями такси. Получайте пассивный доход от работы парка, верифицированный оракулом Яндекс Флит на блокчейне Solana.',
  openGraph: {
    title: 'DriveToken — Токенизация автопарка такси',
    description: 'Долевое владение авто на Solana. Реальные авто, реальный доход.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
