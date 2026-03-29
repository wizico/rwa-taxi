'use client';

import Link from 'next/link';
import { TrendingUp, MapPin, Fuel } from 'lucide-react';
import { CarData } from '@/types';
import { useRates } from '@/hooks/useRates';
import styles from './CarCard.module.css';

interface Props {
  car: CarData;
}

export default function CarCard({ car }: Props) {
  const { rates } = useRates();
  const fundingPercent = Math.round((car.soldTokens / car.totalTokens) * 100);

  const statusLabel = {
    funding: 'Сбор средств',
    active: 'Активен',
    completed: 'Завершён',
  }[car.status];

  const statusClass = {
    funding: styles.statusFunding,
    active: styles.statusActive,
    completed: styles.statusCompleted,
  }[car.status];

  return (
    <Link href={`/cars/${car.id}`} className={styles.card}>
      <div className={styles.imageWrap}>
        {car.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={car.image}
            alt={`${car.make} ${car.model}`}
            className={styles.carImage}
            onError={(e) => {
              // If image fails to load, show placeholder
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove(styles.hidden);
            }}
          />
        ) : null}
        <div className={`${styles.imagePlaceholder} ${car.image ? styles.hidden : ''}`}>
          <Fuel size={32} strokeWidth={1.5} />
          <span>{car.make} {car.model}</span>
        </div>
        <span className={`${styles.status} ${statusClass}`}>{statusLabel}</span>
        <span className={styles.apyBadge}>
          <TrendingUp size={12} />
          {car.apyPercent}% APY
        </span>
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h3 className={styles.title}>{car.make} {car.model}</h3>
          <span className={styles.year}>{car.year}</span>
        </div>

        <div className={styles.meta}>
          <span className={styles.metaItem}>
            <MapPin size={14} />
            {car.taxiPark}
          </span>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{car.tokenPrice} SOL</span>
            <span className={styles.statLabel}>~{(car.tokenPrice * rates.solKzt).toLocaleString('ru-RU')} ₸</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{car.dailyIncome} SOL</span>
            <span className={styles.statLabel}>~{(Number(car.dailyIncome) * rates.solKzt).toLocaleString('ru-RU')} ₸/день</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{car.totalRides.toLocaleString('ru-RU')}</span>
            <span className={styles.statLabel}>Поездок</span>
          </div>
        </div>

        <div className={styles.funding}>
          <div className={styles.fundingHeader}>
            <span className={styles.fundingLabel}>Прогресс сбора</span>
            <span className={styles.fundingPercent}>{fundingPercent}%</span>
          </div>
          <div className="progress">
            <div className="progress__fill" style={{ width: `${fundingPercent}%` }}></div>
          </div>
          <div className={styles.fundingDetail}>
            <span>{car.soldTokens} / {car.totalTokens} токенов продано</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
