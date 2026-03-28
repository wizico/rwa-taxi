'use client';

import { motion } from 'framer-motion';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Wallet,
  TrendingUp,
  Coins,
  BarChart3,
  ArrowUpRight,
  CheckCircle,
} from 'lucide-react';
import Link from 'next/link';
import { MOCK_PORTFOLIO } from '@/data/mock';
import { useState } from 'react';
import styles from './page.module.css';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

export default function DashboardPage() {
  const { connected, publicKey } = useWallet();
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const totalInvested = MOCK_PORTFOLIO.reduce((s, h) => s + h.invested, 0);
  const totalEarned = MOCK_PORTFOLIO.reduce((s, h) => s + h.earned, 0);
  const totalPending = MOCK_PORTFOLIO.reduce((s, h) => s + h.pendingYield, 0);
  const totalTokens = MOCK_PORTFOLIO.reduce((s, h) => s + h.tokensHeld, 0);

  const handleClaim = async () => {
    setClaiming(true);
    await new Promise((r) => setTimeout(r, 2000));
    setClaiming(false);
    setClaimed(true);
    setTimeout(() => setClaimed(false), 4000);
  };

  if (!connected) {
    return (
      <div className={styles.connectPage}>
        <div className={styles.connectCard}>
          <div className={styles.connectIcon}>
            <Wallet size={40} />
          </div>
          <h1 className={styles.connectTitle}>Подключите кошелёк</h1>
          <p className={styles.connectDesc}>
            Подключите Solana-кошелёк, чтобы видеть портфель, отслеживать доходы
            и забирать выплаты.
          </p>
          <WalletMultiButton />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Кабинет инвестора</h1>
            <p className={styles.wallet}>
              {publicKey?.toBase58().slice(0, 4)}...{publicKey?.toBase58().slice(-4)}
            </p>
          </div>
          <button
            className={`btn btn--primary ${styles.claimBtn}`}
            onClick={handleClaim}
            disabled={claiming || claimed || totalPending === 0}
          >
            {claiming ? (
              'Обработка...'
            ) : claimed ? (
              <>
                <CheckCircle size={16} /> Получено!
              </>
            ) : (
              <>
                <Coins size={16} /> Забрать ${totalPending}
              </>
            )}
          </button>
        </div>

        <motion.div
          className={styles.kpis}
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          {[
            {
              icon: <Wallet size={22} />,
              label: 'Инвестировано',
              value: `$${totalInvested.toLocaleString()}`,
            },
            {
              icon: <TrendingUp size={22} />,
              label: 'Заработано',
              value: `$${totalEarned.toLocaleString()}`,
              accent: true,
            },
            {
              icon: <Coins size={22} />,
              label: 'Ожидает выплаты',
              value: `$${totalPending}`,
            },
            {
              icon: <BarChart3 size={22} />,
              label: 'Токенов в портфеле',
              value: totalTokens.toString(),
            },
          ].map((kpi, i) => (
            <motion.div
              key={i}
              variants={fadeUp}
              className={`${styles.kpiCard} ${kpi.accent ? styles.kpiAccent : ''}`}
            >
              <div className={styles.kpiIcon}>{kpi.icon}</div>
              <div className={styles.kpiValue}>{kpi.value}</div>
              <div className={styles.kpiLabel}>{kpi.label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Yield Chart */}
        <motion.div
          className={styles.chartSection}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h3 className={styles.sectionTitle}>Обзор доходности</h3>
          <div className={styles.chart}>
            <div className={styles.chartBars}>
              {MOCK_PORTFOLIO[0].car.yieldHistory.map((h, i) => {
                const maxIncome = Math.max(
                  ...MOCK_PORTFOLIO[0].car.yieldHistory.map((x) => x.income)
                );
                const pct = (h.income / maxIncome) * 100;
                return (
                  <div key={i} className={styles.chartBar}>
                    <div
                      className={styles.chartBarFill}
                      style={{ height: `${pct}%` }}
                    />
                    <span className={styles.chartBarLabel}>
                      {h.month.split(' ')[0].slice(0, 3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Holdings Table */}
        <motion.div
          className={styles.holdingsSection}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <h3 className={styles.sectionTitle}>Ваши активы</h3>
          <div className={styles.table}>
            <div className={styles.tableHeader}>
              <span>Автомобиль</span>
              <span>Токены</span>
              <span>Вложено</span>
              <span>Заработано</span>
              <span>Ожидает</span>
              <span></span>
            </div>
            {MOCK_PORTFOLIO.map((holding) => (
              <div key={holding.carId} className={styles.tableRow}>
                <div className={styles.tableCarInfo}>
                  <span className={styles.tableCarName}>
                    {holding.car.make} {holding.car.model}
                  </span>
                  <span className={styles.tableCarSub}>
                    {holding.car.year} · {holding.car.apyPercent}% APY
                  </span>
                </div>
                <span className={styles.tableTokens}>{holding.tokensHeld}</span>
                <span>${holding.invested.toLocaleString()}</span>
                <span className={styles.tableEarned}>${holding.earned}</span>
                <span className={styles.tablePending}>${holding.pendingYield}</span>
                <Link
                  href={`/cars/${holding.carId}`}
                  className={styles.tableLink}
                >
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
