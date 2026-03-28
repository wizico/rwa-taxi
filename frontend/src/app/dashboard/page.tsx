'use client';

import { motion } from 'framer-motion';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import dynamic from 'next/dynamic';
import {
  Wallet,
  TrendingUp,
  Coins,
  BarChart3,
  ArrowUpRight,
  CheckCircle,
  Loader2,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { getInvestorHoldings, claimYieldOnChain } from '@/utils/anchor';
import styles from './page.module.css';

const WalletMultiButtonDynamic = dynamic(
  async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);

const MOCK_YIELD_HISTORY = [
  { month: 'Oct', income: 320 },
  { month: 'Nov', income: 410 },
  { month: 'Dec', income: 480 },
  { month: 'Jan', income: 450 },
  { month: 'Feb', income: 420 },
  { month: 'Mar', income: 390 },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

export default function DashboardPage() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const { connected, publicKey } = wallet;
  const [claiming, setClaiming] = useState<string | null>(null);
  const [claimed, setClaimed] = useState<string | null>(null);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!connected || !publicKey) {
      setLoading(false);
      return;
    }
    async function loadHoldings() {
      setLoading(true);
      try {
        const result = await getInvestorHoldings(connection, publicKey!);
        setHoldings(result);
      } catch (err) {
        console.error('Failed to load holdings', err);
      } finally {
        setLoading(false);
      }
    }
    loadHoldings();
  }, [connected, publicKey, connection]);

  const totalInvested = holdings.reduce((s, h) => s + h.invested, 0);
  const totalEarned = holdings.reduce((s, h) => s + h.earned, 0);
  const totalPending = holdings.reduce((s, h) => s + h.pendingYield, 0);
  const totalTokens = holdings.reduce((s, h) => s + h.tokensHeld, 0);

  const handleClaim = async (carId: string, mint: string) => {
    if (!wallet.publicKey) return;
    setClaiming(carId);
    try {
      const sig = await claimYieldOnChain(wallet as any, connection, carId, mint);
      console.log('Claimed yield tx:', sig);
      setClaimed(carId);
      // Reset pending yield in UI
      setHoldings(prev =>
        prev.map(h => h.carId === carId ? { ...h, pendingYield: 0 } : h)
      );
      setTimeout(() => setClaimed(null), 4000);
    } catch (err) {
      console.error('Claim failed:', err);
      alert('Ошибка. Убедитесь что yield доступен для этого авто.');
    } finally {
      setClaiming(null);
    }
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
          <WalletMultiButtonDynamic />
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
              <span style={{ marginLeft: '8px', color: 'var(--color-success)', fontSize: '12px' }}>● Solana Devnet</span>
            </p>
          </div>
          {totalPending > 0 && (
            <button
              className={`btn btn--primary ${styles.claimBtn}`}
              onClick={() => {
                const h = holdings.find(h => h.pendingYield > 0);
                if (h) handleClaim(h.carId, h.car.mint);
              }}
              disabled={!!claiming}
            >
              {claiming ? (
                <><Loader2 size={16} className="animate-spin" /> Обработка...</>
              ) : (
                <><Coins size={16} /> Забрать ${totalPending}</>
              )}
            </button>
          )}
        </div>

        {/* KPIs */}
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
              {MOCK_YIELD_HISTORY.map((h, i) => {
                const maxIncome = Math.max(...MOCK_YIELD_HISTORY.map((x) => x.income));
                const pct = (h.income / maxIncome) * 100;
                return (
                  <div key={i} className={styles.chartBar}>
                    <div
                      className={styles.chartBarFill}
                      style={{ height: `${pct}%` }}
                    />
                    <span className={styles.chartBarLabel}>{h.month}</span>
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

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <Loader2 className="animate-spin" size={36} color="#593CFB" />
              <p style={{ color: 'var(--color-muted)', marginTop: '12px' }}>Загружаем покупки с блокчейна...</p>
            </div>
          ) : holdings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <Coins size={48} strokeWidth={1} style={{ color: 'var(--color-muted)', margin: '0 auto' }} />
              <p style={{ color: 'var(--color-muted)', marginTop: '16px' }}>
                У вас пока нет активов. Купите токены авто на маркетплейсе!
              </p>
              <Link href="/cars" className="btn btn--primary" style={{ marginTop: '20px', display: 'inline-block' }}>
                На маркетплейс
              </Link>
            </div>
          ) : (
            <div className={styles.table}>
              <div className={styles.tableHeader}>
                <span>Автомобиль</span>
                <span>Токены</span>
                <span>Вложено</span>
                <span>Заработано</span>
                <span>Ожидает</span>
                <span></span>
              </div>
              {holdings.map((holding) => (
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
                  <span className={styles.tablePending}>
                    {holding.pendingYield > 0 ? (
                      <button
                        className="btn btn--sm"
                        style={{ fontSize: '12px', padding: '4px 10px' }}
                        onClick={() => handleClaim(holding.carId, holding.car.mint)}
                        disabled={!!claiming || claimed === holding.carId}
                      >
                        {claimed === holding.carId ? (
                          <><CheckCircle size={12} /> Получено!</>
                        ) : claiming === holding.carId ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <><Zap size={12} /> ${holding.pendingYield}</>
                        )}
                      </button>
                    ) : (
                      <span>${holding.pendingYield}</span>
                    )}
                  </span>
                  <Link
                    href={`/cars/${holding.carId}`}
                    className={styles.tableLink}
                  >
                    <ArrowUpRight size={16} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
