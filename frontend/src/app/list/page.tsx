'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import dynamic from 'next/dynamic';
import { initializeCarOnChain } from '../../utils/anchor';

const WalletMultiButtonDynamic = dynamic(
  async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);
import {
  Car,
  Upload,
  CheckCircle,
  Wallet,
  Info,
  ExternalLink,
} from 'lucide-react';
import styles from './page.module.css';

export default function ListCarPage() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const { connected, publicKey } = wallet;
  
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [txSignature, setTxSignature] = useState('');
  const [form, setForm] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear().toString(),
    taxiPark: '',
    engine: '',
    transmission: 'Автомат',
    fuelType: 'Бензин',
    tokenPrice: '50',
    totalTokens: '1000',
  });

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !wallet) return;

    setSubmitting(true);

    try {
      // Real on-chain TX: Create Token-2022 Mint + Anchor initialize_car
      // The price needs to be converted to lamports. Usually 1 Token = X USDC (6 decimals)
      // For this hackathon MVP, we use SOL lamports as base representation.
      const priceLamports = parseFloat(form.tokenPrice) * 1_000_000;
      const total = parseInt(form.totalTokens);
      const year = parseInt(form.year);

      const result = await initializeCarOnChain(
        wallet,
        connection,
        form.make,
        form.model,
        year,
        priceLamports,
        total
      );

      console.log('Successfully created car token:', result);
      setTxSignature(result.signature);
      setSuccess(true);
    } catch (err) {
      console.error('Failed to create car on-chain:', err);
      alert('Ошибка при создании токена. Проверьте консоль для деталей.');
    } finally {
      setSubmitting(false);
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
            Подключите Solana-кошелёк, чтобы разместить ваш автомобиль
            на маркетплейсе и токенизировать его.
          </p>
          <WalletMultiButtonDynamic />
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className={styles.connectPage}>
        <motion.div
          className={styles.successCard}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className={styles.successIcon}>
            <CheckCircle size={48} />
          </div>
          <h1 className={styles.successTitle}>Авто размещено!</h1>
          <p className={styles.successDesc}>
            Ваш {form.make} {form.model} {form.year} токенизирован на Solana.
            <br/>
            {form.totalTokens} токенов по ${form.tokenPrice} каждый доступны для инвесторов.
          </p>
          <div className={styles.successMeta}>
            <span>Кошелёк: {publicKey?.toBase58().slice(0, 8)}...</span>
            <span>Сеть: Solana Devnet</span>
          </div>
          <a href="/cars" className="btn btn--primary btn--lg">
            К маркетплейсу
          </a>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="container container--narrow">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className={styles.header}>
            <div className={styles.headerIcon}>
              <Upload size={24} />
            </div>
            <h1 className={styles.title}>Разместить автомобиль</h1>
            <p className={styles.subtitle}>
              Заполните данные о вашем авто. После отправки будет создан токен
              Token-2022 на Solana, и инвесторы смогут покупать доли.
            </p>
          </div>

          <div className={styles.walletBadge}>
            <Wallet size={14} />
            <span>{publicKey?.toBase58().slice(0, 4)}...{publicKey?.toBase58().slice(-4)}</span>
            <span className={styles.walletNetwork}>Devnet</span>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>
                <Car size={18} /> Данные автомобиля
              </h3>
              <div className={styles.row}>
                <div className={styles.field}>
                  <label>Марка *</label>
                  <input
                    required
                    type="text"
                    placeholder="Toyota"
                    value={form.make}
                    onChange={(e) => updateField('make', e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Модель *</label>
                  <input
                    required
                    type="text"
                    placeholder="Camry 70"
                    value={form.model}
                    onChange={(e) => updateField('model', e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label>Год выпуска *</label>
                  <input
                    required
                    type="number"
                    min="2015"
                    max="2026"
                    value={form.year}
                    onChange={(e) => updateField('year', e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Таксопарк</label>
                  <input
                    type="text"
                    placeholder="Яндекс Такси Алматы"
                    value={form.taxiPark}
                    onChange={(e) => updateField('taxiPark', e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label>Двигатель</label>
                  <input
                    type="text"
                    placeholder="2.5L 4-цил."
                    value={form.engine}
                    onChange={(e) => updateField('engine', e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Коробка передач</label>
                  <select
                    value={form.transmission}
                    onChange={(e) => updateField('transmission', e.target.value)}
                  >
                    <option>Автомат</option>
                    <option>Механика</option>
                    <option>Вариатор</option>
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label>Тип топлива</label>
                <select
                  value={form.fuelType}
                  onChange={(e) => updateField('fuelType', e.target.value)}
                >
                  <option>Бензин</option>
                  <option>Дизель</option>
                  <option>Газ</option>
                  <option>Гибрид</option>
                  <option>Электро</option>
                </select>
              </div>
            </div>

            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>
                <Info size={18} /> Параметры токенизации
              </h3>
              <div className={styles.row}>
                <div className={styles.field}>
                  <label>Цена 1 токена (USD) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="10000"
                    value={form.tokenPrice}
                    onChange={(e) => updateField('tokenPrice', e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Количество токенов *</label>
                  <input
                    required
                    type="number"
                    min="10"
                    max="10000"
                    value={form.totalTokens}
                    onChange={(e) => updateField('totalTokens', e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.totalValue}>
                <span>Общая стоимость авто:</span>
                <strong>${(parseInt(form.tokenPrice || '0') * parseInt(form.totalTokens || '0')).toLocaleString()}</strong>
              </div>
            </div>

            <div className={styles.infoBox}>
              <Info size={16} />
              <p>
                После отправки будет создан токен <strong>Token-2022</strong> на Solana Devnet.
                Данные авто будут записаны в метадату токена on-chain: марка, модель, год.
                Инвесторы смогут покупать токены и получать доход.
              </p>
            </div>

            <button
              type="submit"
              className={`btn btn--primary btn--full btn--lg ${styles.submitBtn}`}
              disabled={submitting || !form.make || !form.model}
            >
              {submitting ? 'Создание токена on-chain...' : 'Токенизировать автомобиль'}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
