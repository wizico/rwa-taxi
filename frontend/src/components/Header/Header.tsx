'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import styles from './Header.module.css';

const WalletMultiButtonDynamic = dynamic(
  async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);

const NAV_LINKS = [
  { href: '/cars', label: 'Автомобили' },
  { href: '/list', label: 'Разместить авто' },
  { href: '/#how-it-works', label: 'Как это работает' },
  { href: '/dashboard', label: 'Кабинет' },
];

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.logo}>
          <div className={styles.logoIcon}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="8" fill="#593CFB"/>
              <path d="M7 14L11 10L15 14L19 10L21 12V18H7V14Z" fill="white" opacity="0.9"/>
              <circle cx="11" cy="19" r="2" fill="white"/>
              <circle cx="19" cy="19" r="2" fill="white"/>
            </svg>
          </div>
          <span className={styles.logoText}>DriveToken</span>
        </Link>

        <nav className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.navLink} ${pathname === link.href ? styles.navLinkActive : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className={styles.walletMobile}>
            <WalletMultiButtonDynamic />
          </div>
        </nav>

        <div className={styles.actions}>
          <div className={styles.walletDesktop}>
            <WalletMultiButtonDynamic />
          </div>
          <button
            className={styles.menuBtn}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Меню"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
}
