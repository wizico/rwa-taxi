'use client';

import { ReactNode } from 'react';
import { SolanaWalletProvider } from '@/components/WalletProvider';
import Header from '@/components/Header/Header';
import Footer from '@/components/Footer/Footer';

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <SolanaWalletProvider>
      <Header />
      <main>{children}</main>
      <Footer />
    </SolanaWalletProvider>
  );
}
