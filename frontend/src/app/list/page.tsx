'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import dynamic from 'next/dynamic';
import { initializeCarOnChain } from '../../utils/anchor';
import { useRates } from '@/hooks/useRates';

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
  ImagePlus,
  X,
} from 'lucide-react';
import styles from './page.module.css';

export default function ListCarPage() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const { connected, publicKey } = wallet;
  const { rates } = useRates();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [txSignature, setTxSignature] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [form, setForm] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear().toString(),
    taxiPark: '',
    engine: '',
    transmission: 'Автомат',
    fuelType: 'Бензин',
    licensePlate: '',
    tokenPrice: '0.1',
    totalTokens: '1000',
  });

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const uploadPhoto = async (): Promise<string | undefined> => {
    if (!photoFile) return undefined;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('file', photoFile);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data.url as string;
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !wallet) return;

    setSubmitting(true);

    try {
      // 1. Upload photo first (if provided)
      const photoUrl = await uploadPhoto();

      // 2. Tokenize car on-chain with photo in metadata
      const priceLamports = parseFloat(form.tokenPrice) * 1_000_000_000;
      const total = parseInt(form.totalTokens);
      const year = parseInt(form.year);

      const result = await initializeCarOnChain(
        wallet as any,
        connection,
        form.make,
        form.model,
        year,
        priceLamports,
        total,
        photoUrl,
        form.taxiPark || undefined,
        {
          engine: form.engine || undefined,
          transmission: form.transmission || undefined,
          fuelType: form.fuelType || undefined,
          licensePlate: form.licensePlate || undefined,
        },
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
            {form.totalTokens} токенов по {form.tokenPrice} SOL (~{(parseFloat(form.tokenPrice||'0') * rates.solKzt).toLocaleString('ru-RU')} ₸) каждый доступны для инвесторов.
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
            {/* Photo Upload */}
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>
                <ImagePlus size={18} /> Фотография автомобиля
              </h3>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handlePhotoChange}
              />
              {photoPreview ? (
                <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', maxHeight: '220px' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Предпросмотр"
                    style={{ width: '100%', height: '220px', objectFit: 'cover' }}
                  />
                  <button
                    type="button"
                    onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}
                    style={{
                      position: 'absolute', top: '8px', right: '8px',
                      background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%',
                      width: '32px', height: '32px', cursor: 'pointer', color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                  >
                    <X size={16} />
                  </button>
                  <div style={{
                    position: 'absolute', bottom: '8px', left: '8px',
                    background: 'rgba(89,60,251,0.85)', borderRadius: '8px',
                    padding: '4px 10px', color: '#fff', fontSize: '12px'
                  }}>
                    {uploadingPhoto ? 'Загружаем...' : '✓ Фото выбрано'}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    width: '100%', height: '160px', border: '2px dashed var(--color-border)',
                    borderRadius: '12px', background: 'var(--color-surface)',
                    cursor: 'pointer', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', gap: '12px',
                    color: 'var(--color-muted)', transition: 'border-color 0.2s'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                >
                  <ImagePlus size={32} strokeWidth={1.5} />
                  <span>Нажмите чтобы добавить фото<br /><small>JPG, PNG, WebP до 5 МБ</small></span>
                </button>
              )}
            </div>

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
                <div className={styles.field}>
                  <label>Гос. номер авто *</label>
                  <input
                    required
                    type="text"
                    placeholder="123ABC01"
                    value={form.licensePlate}
                    onChange={(e) => updateField('licensePlate', e.target.value)}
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
                  <label>
                    Цена 1 токена (SOL) * 
                    <span style={{fontWeight:'normal', color:'var(--color-muted)', marginLeft:'8px'}}>
                      (~{(parseFloat(form.tokenPrice||'0') * rates.solKzt).toLocaleString('ru-RU')} ₸)
                    </span>
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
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
                <strong>
                  {(parseFloat(form.tokenPrice || '0') * parseInt(form.totalTokens || '0')).toLocaleString('ru-RU')} SOL
                  <div style={{fontSize:'12px', color:'var(--color-muted)', fontWeight:'normal', marginTop:'4px'}}>
                    (~{(parseFloat(form.tokenPrice || '0') * parseInt(form.totalTokens || '0') * rates.solKzt).toLocaleString('ru-RU')} ₸)
                  </div>
                </strong>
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
