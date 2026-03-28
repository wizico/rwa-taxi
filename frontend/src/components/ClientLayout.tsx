'use client';

import { ReactNode } from 'react';
import { SolanaWalletProvider } from '@/components/WalletProvider';
import Header from '@/components/Header/Header';
import Footer from '@/components/Footer/Footer';
import ErrorBoundary from '@/components/ErrorBoundary';

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <SolanaWalletProvider>
      <ErrorBoundary>
        <Header />
        <main>{children}</main>
        <Footer />
      </ErrorBoundary>
    </SolanaWalletProvider>
  );
}
