import Link from 'next/link';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <div className={styles.logo}>
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <rect width="28" height="28" rx="8" fill="#593CFB"/>
                <path d="M7 14L11 10L15 14L19 10L21 12V18H7V14Z" fill="white" opacity="0.9"/>
                <circle cx="11" cy="19" r="2" fill="white"/>
                <circle cx="19" cy="19" r="2" fill="white"/>
              </svg>
              <span>DriveToken</span>
            </div>
            <p className={styles.desc}>
              Долевое владение автомобилями такси, токенизированное на блокчейне Solana. Инвестируйте в реальные авто, получайте реальный доход.
            </p>
          </div>

          <div className={styles.col}>
            <h4 className={styles.colTitle}>Платформа</h4>
            <Link href="/cars" className={styles.link}>Автомобили</Link>
            <Link href="/dashboard" className={styles.link}>Кабинет</Link>
            <Link href="/#how-it-works" className={styles.link}>Как это работает</Link>
            <Link href="/#faq" className={styles.link}>Вопросы и ответы</Link>
          </div>

          <div className={styles.col}>
            <h4 className={styles.colTitle}>Ресурсы</h4>
            <a href="#" className={styles.link}>Документация</a>
            <a href="#" className={styles.link}>Solana Explorer</a>
            <a href="#" className={styles.link}>Данные Оракула</a>
            <a href="#" className={styles.link}>Смарт-контракты</a>
          </div>

          <div className={styles.col}>
            <h4 className={styles.colTitle}>Технологии</h4>
            <div className={styles.techBadges}>
              <span className={styles.techBadge}>Solana</span>
              <span className={styles.techBadge}>Next.js</span>
              <span className={styles.techBadge}>NestJS</span>
              <span className={styles.techBadge}>Яндекс Флит</span>
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.copy}>© 2026 DriveToken. Все права защищены.</p>
          <p className={styles.network}>
            <span className={styles.dot}></span>
            Solana Devnet
          </p>
        </div>
      </div>
    </footer>
  );
}
