'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import dynamic from 'next/dynamic';
import { getCarOnChain, buyTokensOnChain } from '@/utils/anchor';
import { useRates } from '@/hooks/useRates';
import useSWR from 'swr';
import {
  ArrowLeft,
  TrendingUp,
  MapPin,
  Gauge,
  Car,
  Fuel,
  Calendar,
  Shield,
  Zap,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import styles from './page.module.css';

const WalletMultiButtonDynamic = dynamic(
  async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);

export default function CarDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const wallet = useWallet();
  const { connection } = useConnection();
  const { connected } = wallet;
  const [buying, setBuying] = useState(false);
  const [bought, setBought] = useState(false);
  const [tokenAmount, setTokenAmount] = useState(1);
  const { rates } = useRates();
  const { data: carData, isLoading: loading, mutate } = useSWR(
    id && connection ? ['car', id] : null,
    () => getCarOnChain(connection, id)
  );

  const car = carData || null;

  if (loading) {
    return <div className="container" style={{padding: '100px 0', textAlign: 'center'}}><Loader2 className="animate-spin" size={48} color="#593CFB" /></div>;
  }

  if (!car) {
    return (
      <div className={styles.notFound}>
        <div className="container">
          <h1>Автомобиль не найден</h1>
          <button className="btn btn--primary" onClick={() => router.push('/cars')}>
            К автомобилям
          </button>
        </div>
      </div>
    );
  }

  const fundingPercent = Math.round((car.soldTokens / car.totalTokens) * 100);
  const remaining = car.totalTokens - car.soldTokens;

  const handleBuy = async () => {
    if (!wallet || !wallet.publicKey) return;
    setBuying(true);
    try {
      const signature = await buyTokensOnChain(
        wallet as any,
        connection,
        car.id,
        car.mint,
        tokenAmount
      );
      console.log('Token purchase confirmed:', signature);
      setBought(true);
      // Update local state to reflect purchase without revalidation yet
      mutate({ ...car, soldTokens: car.soldTokens + tokenAmount }, false);
      setTimeout(() => setBought(false), 4000);
    } catch(err) {
      console.error('Purchase failed:', err);
      alert('Ошибка транзакции. Убедитесь, что у вас есть Devnet SOL.');
    } finally {
      setBuying(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className="container">
        <button className={styles.back} onClick={() => router.back()}>
          <ArrowLeft size={18} />
          Назад
        </button>

        <div className={styles.layout}>
          {/* Left: Car Info */}
          <div className={styles.left}>
            <motion.div
              className={styles.imageSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              {car.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={car.image}
                  alt={`${car.make} ${car.model}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-lg)' }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className={styles.imagePlaceholder}>
                  <Car size={64} strokeWidth={1} />
                  <span className={styles.imageLabel}>{car.make} {car.model} {car.year}</span>
                </div>
              )}
              <div className={styles.badges}>
                <span className={`badge badge--${car.status === 'active' ? 'success' : car.status === 'funding' ? 'warning' : 'primary'}`}>
                  {car.status === 'active' ? 'АКТИВЕН' : car.status === 'funding' ? 'СБОР СРЕДСТВ' : 'ЗАВЕРШЁН'}
                </span>
                <span className="badge badge--success">
                  <TrendingUp size={12} />
                  {car.apyPercent}% APY
                </span>
              </div>
            </motion.div>

            <motion.div
              className={styles.specsSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h3 className={styles.sectionTitle}>Характеристики</h3>
              <div className={styles.specsGrid}>
                <div className={styles.specItem}>
                  <Car size={16} />
                  <span className={styles.specLabel}>Марка и модель</span>
                  <span className={styles.specValue}>{car.make} {car.model}</span>
                </div>
                <div className={styles.specItem}>
                  <Calendar size={16} />
                  <span className={styles.specLabel}>Год выпуска</span>
                  <span className={styles.specValue}>{car.year}</span>
                </div>
                <div className={styles.specItem}>
                  <Fuel size={16} />
                  <span className={styles.specLabel}>Двигатель</span>
                  <span className={styles.specValue}>{car.specs?.engine || '—'}</span>
                </div>
                <div className={styles.specItem}>
                  <Gauge size={16} />
                  <span className={styles.specLabel}>Коробка передач</span>
                  <span className={styles.specValue}>{car.specs?.transmission || '—'}</span>
                </div>
                <div className={styles.specItem}>
                  <MapPin size={16} />
                  <span className={styles.specLabel}>Таксопарк</span>
                  <span className={styles.specValue}>{car.taxiPark}</span>
                </div>
                <div className={styles.specItem}>
                  <Shield size={16} />
                  <span className={styles.specLabel}>Топливо</span>
                  <span className={styles.specValue}>{car.specs?.fuelType || '—'}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              className={styles.yieldSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h3 className={styles.sectionTitle}>История доходности (данные оракула)</h3>
              <div className={styles.yieldTable}>
                <div className={styles.yieldHeader}>
                  <span>Месяц</span>
                  <span>Доход</span>
                  <span>Пробег</span>
                  <span>Поездки</span>
                </div>
                {car.yieldHistory && car.yieldHistory.length > 0 ? car.yieldHistory.map((row: any, i: number) => (
                  <div
                    key={i}
                    className={`${styles.yieldRow} ${i % 2 === 0 ? styles.yieldRowAlt : ''}`}
                  >
                    <span>{row.month}</span>
                    <span className={styles.yieldIncome}>
                      {row.income.toLocaleString('ru-RU')} SOL
                      <div style={{fontSize:'0.8rem', color:'var(--color-muted)', fontWeight:'normal'}}>~{(row.income * rates.solKzt).toLocaleString('ru-RU')} ₸</div>
                    </span>
                    <span>{row.mileage.toLocaleString('ru-RU')} км</span>
                    <span>{row.rides.toLocaleString('ru-RU')}</span>
                  </div>
                )) : (
                  <div className={styles.yieldRow}>
                    <span style={{ gridColumn: '1 / -1', textAlign: 'center', opacity: 0.5 }}>
                      Данные оракула ещё не опубликованы
                    </span>
                  </div>
                )}
              </div>
              <div className={styles.oracleNote}>
                <Zap size={14} />
                Данные из Яндекс Флит API через NestJS оракул · Обновление каждые 30 мин
              </div>
            </motion.div>
          </div>

          {/* Right: Investment Panel */}
          <div className={styles.right}>
            <motion.div
              className={styles.investPanel}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <h2 className={styles.panelTitle}>{car.make} {car.model}</h2>

              <div className={styles.panelStats}>
                <div className={styles.panelStat}>
                  <span className={styles.panelStatLabel}>Цена токена</span>
                  <span className={styles.panelStatValue}>
                    {car.tokenPrice} SOL
                    <div style={{fontSize:'0.8rem', color:'var(--color-muted)', fontWeight:'normal'}}>~{(car.tokenPrice * rates.solKzt).toLocaleString('ru-RU')} ₸</div>
                  </span>
                </div>
                <div className={styles.panelStat}>
                  <span className={styles.panelStatLabel}>Доход/день</span>
                  <span className={styles.panelStatValue}>
                    {car.dailyIncome} SOL
                    <div style={{fontSize:'0.8rem', color:'var(--color-muted)', fontWeight:'normal'}}>~{(Number(car.dailyIncome) * rates.solKzt).toLocaleString('ru-RU')} ₸</div>
                  </span>
                </div>
                <div className={styles.panelStat}>
                  <span className={styles.panelStatLabel}>APY</span>
                  <span className={`${styles.panelStatValue} ${styles.panelStatGreen}`}>
                    {car.apyPercent}%
                  </span>
                </div>
                <div className={styles.panelStat}>
                  <span className={styles.panelStatLabel}>Общий пробег</span>
                  <span className={styles.panelStatValue}>
                    {(car.totalMileage ?? 0).toLocaleString('ru-RU')} км
                  </span>
                </div>
              </div>

              <div className={styles.panelFunding}>
                <div className={styles.panelFundingHeader}>
                  <span>Прогресс сбора</span>
                  <span className={styles.panelFundingPercent}>{fundingPercent}%</span>
                </div>
                <div className="progress">
                  <div className="progress__fill" style={{ width: `${fundingPercent}%` }}></div>
                </div>
                <div className={styles.panelFundingDetail}>
                  <span>{car.soldTokens} продано</span>
                  <span>{remaining} осталось</span>
                </div>
              </div>

              {remaining > 0 && (
                <>
                  <div className={styles.tokenInput}>
                    <label className={styles.tokenInputLabel}>Количество токенов</label>
                    <div className={styles.tokenInputWrap}>
                      <button
                        className={styles.tokenBtn}
                        onClick={() => setTokenAmount(Math.max(1, tokenAmount - 1))}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        value={tokenAmount}
                        onChange={(e) =>
                          setTokenAmount(
                            Math.max(1, Math.min(remaining, parseInt(e.target.value) || 1))
                          )
                        }
                        className={styles.tokenField}
                      />
                      <button
                        className={styles.tokenBtn}
                        onClick={() =>
                          setTokenAmount(Math.min(remaining, tokenAmount + 1))
                        }
                      >
                        +
                      </button>
                    </div>
                    <div className={styles.tokenTotal}>
                      Итого: <strong>{(tokenAmount * car.tokenPrice).toLocaleString('ru-RU')} SOL</strong>
                      <span style={{fontSize:'12px', color:'var(--color-muted)', marginLeft:'8px'}}>
                        (~{(tokenAmount * car.tokenPrice * rates.solKzt).toLocaleString('ru-RU')} ₸)
                      </span>
                    </div>
                  </div>

                  {!connected ? (
                    <div className={styles.connectWrap}>
                      <p className={styles.connectMsg}>Подключите кошелёк для инвестирования</p>
                      <WalletMultiButtonDynamic />
                    </div>
                  ) : (
                    <button
                      className={`btn btn--primary btn--full btn--lg ${styles.buyBtn}`}
                      onClick={handleBuy}
                      disabled={buying || bought}
                    >
                      {buying ? (
                        'Обработка...'
                      ) : bought ? (
                        <>
                          <CheckCircle size={18} /> Покупка успешна!
                        </>
                      ) : (
                        `Купить ${tokenAmount} ${tokenAmount === 1 ? 'токен' : 'токенов'}`
                      )}
                    </button>
                  )}
                </>
              )}

              {remaining === 0 && (
                <div className={styles.soldOut}>
                  <Shield size={20} />
                  <span>Полностью профинансирован</span>
                </div>
              )}

              <div className={styles.panelMeta}>
                <div className={styles.panelMetaItem}>
                  <Shield size={14} />
                  <span>Доход верифицирован on-chain</span>
                </div>
                <div className={styles.panelMetaItem}>
                  <Zap size={14} />
                  <span>Solana Devnet</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
