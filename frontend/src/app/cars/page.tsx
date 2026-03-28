'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, Loader2 } from 'lucide-react';
import CarCard from '@/components/CarCard/CarCard';
import { useConnection } from '@solana/wallet-adapter-react';
import { getAllCarsOnChain } from '@/utils/anchor';
import styles from './page.module.css';

type StatusFilter = 'all' | 'funding' | 'active' | 'completed';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'Все',
  funding: 'Сбор средств',
  active: 'Активные',
  completed: 'Завершённые',
};

export default function CarsPage() {
  const { connection } = useConnection();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  
  const [cars, setCars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCars() {
      try {
        const chainCars = await getAllCarsOnChain(connection);
        setCars(chainCars);
      } catch (err) {
        console.error("Failed to load onchain cars", err);
      } finally {
        setLoading(false);
      }
    }
    loadCars();
  }, [connection]);

  const filtered = cars.filter((car) => {
    if (status !== 'all' && car.status !== status) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        car.make.toLowerCase().includes(q) ||
        car.model.toLowerCase().includes(q) ||
        car.taxiPark.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) {
    return (
      <div className={styles.page}>
        <div className="container" style={{ display: 'flex', justifyContent: 'center', paddingTop: '100px' }}>
          <Loader2 className="animate-spin" size={48} color="#593CFB" />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Автомобили</h1>
            <p className={styles.subtitle}>
              {cars.length} автомобилей доступно для инвестирования
            </p>
          </div>
        </div>

        <div className={styles.filters}>
          <div className={styles.searchWrap}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Поиск по марке, модели или парку..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <div className={styles.tabs}>
            <SlidersHorizontal size={16} className={styles.filterIcon} />
            {(['all', 'funding', 'active', 'completed'] as StatusFilter[]).map(
              (s) => (
                <button
                  key={s}
                  className={`${styles.tab} ${status === s ? styles.tabActive : ''}`}
                  onClick={() => setStatus(s)}
                >
                  {STATUS_LABELS[s]}
                  {s !== 'all' && (
                     <span className={styles.tabCount}>
                       {cars.filter((c) => c.status === s).length}
                     </span>
                  )}
                </button>
              )
            )}
          </div>
        </div>

        <motion.div
          className={styles.grid}
          initial="hidden"
          animate="visible"
          variants={stagger}
          key={status + search}
        >
          {filtered.map((car) => (
            <motion.div key={car.id} variants={fadeUp}>
              <CarCard car={car} />
            </motion.div>
          ))}
        </motion.div>

        {filtered.length === 0 && (
          <div className={styles.empty}>
            <p>Автомобили не найдены. Попробуйте изменить фильтры.</p>
          </div>
        )}
      </div>
    </div>
  );
}
