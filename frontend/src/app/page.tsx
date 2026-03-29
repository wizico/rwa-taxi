'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Shield,
  TrendingUp,
  Wallet,
  Car,
  Users,
  BarChart3,
  ChevronDown,
  Zap,
  Eye,
  Coins,
} from 'lucide-react';
import CarCard from '@/components/CarCard/CarCard';
import { CARS, PLATFORM_STATS } from '@/data/mock';
import { useRates } from '@/hooks/useRates';
import styles from './page.module.css';
import { useState } from 'react';

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.12 } },
};

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { rates } = useRates();
  const featuredCars = CARS.filter((c) => c.status !== 'completed').slice(0, 3);

  const fleetValueSol = Math.round(PLATFORM_STATS.totalFleetValue / rates.solUsd);
  const yieldPaidSol = Math.round(PLATFORM_STATS.totalYieldPaid / rates.solUsd);

  return (
    <>
      {/* ===== HERO ===== */}
      <section className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroGlow2} />
        <div className={`container ${styles.heroInner}`}>
          <motion.div
            className={styles.heroContent}
            initial="hidden"
            animate="visible"
            variants={stagger}
          >
            <motion.div variants={fadeUp} className={styles.heroBadge}>
              <Zap size={14} />
              На блокчейне Solana
            </motion.div>
            <motion.h1 variants={fadeUp} className={styles.heroTitle}>
              Инвестируйте в авто.
              <br />
              <span className={styles.heroTitleAccent}>Получайте реальный доход.</span>
            </motion.h1>
            <motion.p variants={fadeUp} className={styles.heroDesc}>
              Покупайте доли в автомобилях такси в виде токенов на Solana.
              Данные о доходах верифицированы оракулом Яндекс Флит.
              Начните получать пассивный доход уже сегодня.
            </motion.p>
            <motion.div variants={fadeUp} className={styles.heroCtas}>
              <Link href="/cars" className="btn btn--primary btn--lg">
                Смотреть авто <ArrowRight size={18} />
              </Link>
              <Link href="#how-it-works" className="btn btn--outline btn--lg">
                Как это работает
              </Link>
            </motion.div>
            <motion.div variants={fadeUp} className={styles.heroStats}>
              <div className={styles.heroStat}>
                <span className={styles.heroStatValue}>{fleetValueSol.toLocaleString('ru-RU')} SOL</span>
                <span className={styles.heroStatLabel}>
                  Стоимость парка
                  <div style={{fontSize:'0.8rem', opacity:0.7, marginTop:'2px'}}>~{(fleetValueSol * rates.solKzt).toLocaleString('ru-RU')} ₸</div>
                </span>
              </div>
              <div className={styles.heroStatDivider} />
              <div className={styles.heroStat}>
                <span className={styles.heroStatValue}>{PLATFORM_STATS.avgApy}%</span>
                <span className={styles.heroStatLabel}>Средний APY</span>
              </div>
              <div className={styles.heroStatDivider} />
              <div className={styles.heroStat}>
                <span className={styles.heroStatValue}>{PLATFORM_STATS.carsTokenized}</span>
                <span className={styles.heroStatLabel}>Авто в парке</span>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            className={styles.heroVisual}
            initial={{ opacity: 0, scale: 0.9, x: 40 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <div className={styles.heroCard}>
              <div className={styles.heroCardHeader}>
                <span className={styles.heroCardBadge}>ОРАКУЛ</span>
                <Eye size={16} />
              </div>
              <div className={styles.heroCardCar}>Toyota Camry 70</div>
              <div className={styles.heroCardStats}>
                <div>
                  <div className={styles.heroCardStatValue}>1.2 SOL</div>
                  <div className={styles.heroCardStatLabel}>Доход/день <br/><small>~{(1.2 * rates.solKzt).toLocaleString('ru-RU')} ₸</small></div>
                </div>
                <div>
                  <div className={styles.heroCardStatValue}>22.4%</div>
                  <div className={styles.heroCardStatLabel}>APY</div>
                </div>
                <div>
                  <div className={styles.heroCardStatValue}>8 420</div>
                  <div className={styles.heroCardStatLabel}>Поездок</div>
                </div>
              </div>
              <div className={styles.heroCardOracle}>
                <span className={styles.oracleDot} />
                Яндекс Флит · Обновлено 2 мин назад
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===== КАК ЭТО РАБОТАЕТ ===== */}
      <section id="how-it-works" className={`section ${styles.howItWorks}`}>
        <div className="container">
          <motion.div
            className={styles.sectionHeader}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            <motion.h2 variants={fadeUp} className={styles.sectionTitle}>
              Как это работает
            </motion.h2>
            <motion.p variants={fadeUp} className={styles.sectionDesc}>
              От выбора авто до получения дохода — три простых шага.
            </motion.p>
          </motion.div>

          <motion.div
            className={styles.steps}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            {[
              {
                icon: <Car size={28} />,
                step: '01',
                title: 'Выберите авто',
                desc: 'Изучите наш парк токенизированных автомобилей такси с реальными данными о доходах из Яндекс Флит.',
              },
              {
                icon: <Wallet size={28} />,
                step: '02',
                title: 'Подключите кошелёк',
                desc: 'Подключите Solana-кошелёк и купите токены долевого владения. Каждый токен — это доля в автомобиле.',
              },
              {
                icon: <Coins size={28} />,
                step: '03',
                title: 'Получайте доход',
                desc: 'Получайте пропорциональный доход от работы такси. Все доходы верифицированы on-chain через оракул Яндекс Флит.',
              },
            ].map((step, i) => (
              <motion.div key={i} variants={fadeUp} className={styles.stepCard}>
                <div className={styles.stepNumber}>{step.step}</div>
                <div className={styles.stepIcon}>{step.icon}</div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== ИЗБРАННЫЕ АВТО ===== */}
      <section className={`section section--alt ${styles.featured}`}>
        <div className="container">
          <motion.div
            className={styles.sectionHeader}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            <motion.h2 variants={fadeUp} className={styles.sectionTitle}>
              Избранные автомобили
            </motion.h2>
            <motion.p variants={fadeUp} className={styles.sectionDesc}>
              Автомобили с подтверждёнными данными о доходности и высоким потенциалом.
            </motion.p>
          </motion.div>

          <motion.div
            className={styles.carsGrid}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            {featuredCars.map((car) => (
              <motion.div key={car.id} variants={fadeUp}>
                <CarCard car={car} />
              </motion.div>
            ))}
          </motion.div>

          <div className={styles.carsAction}>
            <Link href="/cars" className="btn btn--primary btn--lg">
              Все автомобили <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== СТАТИСТИКА ===== */}
      <section className={`section ${styles.statsSection}`}>
        <div className="container">
          <motion.div
            className={styles.statsGrid}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            {[
              {
                icon: <BarChart3 size={24} />,
                value: `${fleetValueSol.toLocaleString('ru-RU')} SOL`,
                label: 'Стоимость парка',
              },
              {
                icon: <Users size={24} />,
                value: PLATFORM_STATS.activeInvestors.toLocaleString('ru-RU'),
                label: 'Активных инвесторов',
              },
              {
                icon: <TrendingUp size={24} />,
                value: `${PLATFORM_STATS.avgApy}%`,
                label: 'Средний APY',
              },
              {
                icon: <Shield size={24} />,
                value: `${yieldPaidSol.toLocaleString('ru-RU')} SOL`,
                label: 'Выплачено доходов',
              },
            ].map((stat, i) => (
              <motion.div key={i} variants={fadeUp} className={styles.statCard}>
                <div className={styles.statIcon}>{stat.icon}</div>
                <div className={styles.statValue}>{stat.value}</div>
                <div className={styles.statLabel}>{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== ОРАКУЛ ===== */}
      <section className={`section section--alt`}>
        <div className="container">
          <motion.div
            className={styles.sectionHeader}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            <motion.h2 variants={fadeUp} className={styles.sectionTitle}>
              Прозрачные данные оракула
            </motion.h2>
            <motion.p variants={fadeUp} className={styles.sectionDesc}>
              NestJS-бэкенд подключается к Яндекс Флит API каждые 30 минут,
              получает реальные данные о доходах и пробеге и публикует их on-chain.
            </motion.p>
          </motion.div>

          <motion.div
            className={styles.oracleFlow}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            {[
              { label: 'Яндекс Флит API', sub: 'Доходы · Пробег · Поездки' },
              { label: 'NestJS Оракул', sub: 'Агрегация · Валидация · Подпись' },
              { label: 'Solana Devnet', sub: 'Хранение в PDA on-chain' },
              { label: 'Фронтенд', sub: 'Отображение в реальном времени' },
            ].map((node, i) => (
              <motion.div key={i} variants={fadeUp} className={styles.oracleNode}>
                <div className={styles.oracleNodeDot}>{i + 1}</div>
                <div className={styles.oracleNodeLabel}>{node.label}</div>
                <div className={styles.oracleNodeSub}>{node.sub}</div>
                {i < 3 && <div className={styles.oracleArrow}>→</div>}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className={`section`}>
        <div className="container container--narrow">
          <motion.div
            className={styles.sectionHeader}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={stagger}
          >
            <motion.h2 variants={fadeUp} className={styles.sectionTitle}>
              Вопросы и ответы
            </motion.h2>
          </motion.div>

          <div className={styles.faqList}>
            {[
              {
                q: 'Что такое DriveToken?',
                a: 'DriveToken — это платформа долевого владения автомобилями такси. Каждый автомобиль токенизирован на Solana, что позволяет инвесторам покупать доли и получать пропорциональный доход от работы такси.',
              },
              {
                q: 'Как рассчитывается доход?',
                a: 'NestJS-бэкенд (оракул) получает реальные данные о доходах из Яндекс Флит API каждые 30 минут: валовой доход, количество поездок, комиссии и пробег. Доход рассчитывается как ваша пропорциональная доля от чистого дохода.',
              },
              {
                q: 'Данные на блокчейне?',
                a: 'Да. Агрегированные данные о доходности (доход, пробег, поездки) публикуются в Program Derived Address (PDA) на Solana. Любой может проверить данные через Solana Explorer.',
              },
              {
                q: 'Какие кошельки поддерживаются?',
                a: 'Мы поддерживаем кошельки Phantom и Solflare. Платформа работает на Solana Devnet для демонстрации.',
              },
              {
                q: 'Какие автомобили в парке?',
                a: 'В нашем парке Toyota Camry, Hyundai Sonata, Kia K5 и другие популярные модели такси, работающие в Казахстане через Яндекс Такси.',
              },
            ].map((faq, i) => (
              <div
                key={i}
                className={`${styles.faqItem} ${openFaq === i ? styles.faqItemOpen : ''}`}
              >
                <button
                  className={styles.faqQuestion}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span>{faq.q}</span>
                  <ChevronDown size={20} className={styles.faqChevron} />
                </button>
                <div className={styles.faqAnswer}>
                  <p>{faq.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className={styles.ctaSection}>
        <div className="container">
          <motion.div
            className={styles.ctaCard}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className={styles.ctaTitle}>Готовы инвестировать?</h2>
            <p className={styles.ctaDesc}>
              Подключите кошелёк и выберите автомобиль. Реальные авто,
              верифицированные данные, прозрачный доход.
            </p>
            <Link href="/cars" className="btn btn--primary btn--lg">
              Начать <ArrowRight size={18} />
            </Link>
          </motion.div>
        </div>
      </section>
    </>
  );
}
