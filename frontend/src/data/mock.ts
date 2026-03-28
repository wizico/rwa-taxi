export interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  image: string;
  tokenPrice: number;
  totalTokens: number;
  soldTokens: number;
  apyPercent: number;
  dailyIncome: number;
  totalMileage: number;
  totalRides: number;
  taxiPark: string;
  status: 'funding' | 'active' | 'completed';
  specs: {
    engine: string;
    transmission: string;
    fuelType: string;
    color: string;
    licensePlate: string;
  };
  yieldHistory: {
    month: string;
    income: number;
    mileage: number;
    rides: number;
  }[];
}

export interface PortfolioHolding {
  carId: string;
  car: Car;
  tokensHeld: number;
  invested: number;
  earned: number;
  pendingYield: number;
}

export interface PlatformStats {
  totalFleetValue: number;
  activeInvestors: number;
  avgApy: number;
  carsTokenized: number;
  totalYieldPaid: number;
}

export const PLATFORM_STATS: PlatformStats = {
  totalFleetValue: 2_450_000,
  activeInvestors: 1_247,
  avgApy: 18.5,
  carsTokenized: 24,
  totalYieldPaid: 385_000,
};

export const CARS: Car[] = [
  {
    id: '1',
    make: 'Toyota',
    model: 'Camry 70',
    year: 2023,
    image: '/cars/camry.jpg',
    tokenPrice: 50,
    totalTokens: 1000,
    soldTokens: 847,
    apyPercent: 22.4,
    dailyIncome: 185,
    totalMileage: 142_500,
    totalRides: 8_420,
    taxiPark: 'Яндекс Такси Алматы',
    status: 'active',
    specs: {
      engine: '2.5L 4-цил.',
      transmission: 'Автомат',
      fuelType: 'Бензин',
      color: 'Белый',
      licensePlate: '***KZ 01',
    },
    yieldHistory: [
      { month: 'Окт 2025', income: 5200, mileage: 18500, rides: 1050 },
      { month: 'Ноя 2025', income: 5800, mileage: 19200, rides: 1120 },
      { month: 'Дек 2025', income: 6100, mileage: 20100, rides: 1180 },
      { month: 'Янв 2026', income: 5500, mileage: 18800, rides: 1070 },
      { month: 'Фев 2026', income: 5900, mileage: 19500, rides: 1100 },
      { month: 'Мар 2026', income: 6300, mileage: 21000, rides: 1200 },
    ],
  },
  {
    id: '2',
    make: 'Hyundai',
    model: 'Sonata',
    year: 2024,
    image: '/cars/sonata.jpg',
    tokenPrice: 65,
    totalTokens: 800,
    soldTokens: 612,
    apyPercent: 19.8,
    dailyIncome: 165,
    totalMileage: 98_300,
    totalRides: 5_890,
    taxiPark: 'Яндекс Такси Алматы',
    status: 'funding',
    specs: {
      engine: '2.0L Турбо',
      transmission: 'Автомат',
      fuelType: 'Бензин',
      color: 'Серебристый',
      licensePlate: '***KZ 01',
    },
    yieldHistory: [
      { month: 'Ноя 2025', income: 4800, mileage: 16500, rides: 950 },
      { month: 'Дек 2025', income: 5200, mileage: 17200, rides: 1010 },
      { month: 'Янв 2026', income: 4900, mileage: 16800, rides: 970 },
      { month: 'Фев 2026', income: 5100, mileage: 17100, rides: 990 },
      { month: 'Мар 2026', income: 5400, mileage: 17800, rides: 1030 },
    ],
  },
  {
    id: '3',
    make: 'Kia',
    model: 'K5',
    year: 2023,
    image: '/cars/k5.jpg',
    tokenPrice: 55,
    totalTokens: 900,
    soldTokens: 900,
    apyPercent: 21.1,
    dailyIncome: 175,
    totalMileage: 156_200,
    totalRides: 9_150,
    taxiPark: 'Яндекс Такси Астана',
    status: 'active',
    specs: {
      engine: '2.0L GDI',
      transmission: 'Автомат',
      fuelType: 'Бензин',
      color: 'Чёрный',
      licensePlate: '***KZ 01',
    },
    yieldHistory: [
      { month: 'Окт 2025', income: 5000, mileage: 17800, rides: 1020 },
      { month: 'Ноя 2025', income: 5500, mileage: 18500, rides: 1080 },
      { month: 'Дек 2025', income: 5800, mileage: 19200, rides: 1130 },
      { month: 'Янв 2026', income: 5300, mileage: 18000, rides: 1050 },
      { month: 'Фев 2026', income: 5600, mileage: 18800, rides: 1090 },
      { month: 'Мар 2026', income: 6000, mileage: 19800, rides: 1150 },
    ],
  },
  {
    id: '4',
    make: 'Chevrolet',
    model: 'Malibu',
    year: 2022,
    image: '/cars/malibu.jpg',
    tokenPrice: 40,
    totalTokens: 1200,
    soldTokens: 1200,
    apyPercent: 16.5,
    dailyIncome: 140,
    totalMileage: 210_400,
    totalRides: 12_300,
    taxiPark: 'Яндекс Такси Алматы',
    status: 'completed',
    specs: {
      engine: '1.5L Турбо',
      transmission: 'Вариатор',
      fuelType: 'Бензин',
      color: 'Серый',
      licensePlate: '***KZ 01',
    },
    yieldHistory: [
      { month: 'Окт 2025', income: 4200, mileage: 15500, rides: 900 },
      { month: 'Ноя 2025', income: 4500, mileage: 16200, rides: 950 },
      { month: 'Дек 2025', income: 4800, mileage: 17100, rides: 980 },
      { month: 'Янв 2026', income: 4300, mileage: 15800, rides: 910 },
      { month: 'Фев 2026', income: 4600, mileage: 16500, rides: 940 },
      { month: 'Мар 2026', income: 4900, mileage: 17000, rides: 970 },
    ],
  },
  {
    id: '5',
    make: 'Toyota',
    model: 'Corolla',
    year: 2024,
    image: '/cars/corolla.jpg',
    tokenPrice: 45,
    totalTokens: 1100,
    soldTokens: 340,
    apyPercent: 17.2,
    dailyIncome: 150,
    totalMileage: 45_200,
    totalRides: 2_680,
    taxiPark: 'Яндекс Такси Астана',
    status: 'funding',
    specs: {
      engine: '1.8L Гибрид',
      transmission: 'Вариатор',
      fuelType: 'Гибрид',
      color: 'Белый',
      licensePlate: '***KZ 01',
    },
    yieldHistory: [
      { month: 'Янв 2026', income: 4100, mileage: 14500, rides: 840 },
      { month: 'Фев 2026', income: 4400, mileage: 15200, rides: 880 },
      { month: 'Мар 2026', income: 4700, mileage: 15800, rides: 920 },
    ],
  },
  {
    id: '6',
    make: 'Hyundai',
    model: 'Elantra',
    year: 2023,
    image: '/cars/elantra.jpg',
    tokenPrice: 42,
    totalTokens: 950,
    soldTokens: 780,
    apyPercent: 20.3,
    dailyIncome: 160,
    totalMileage: 128_700,
    totalRides: 7_520,
    taxiPark: 'Яндекс Такси Алматы',
    status: 'active',
    specs: {
      engine: '2.0L MPI',
      transmission: 'Автомат',
      fuelType: 'Бензин',
      color: 'Белый',
      licensePlate: '***KZ 01',
    },
    yieldHistory: [
      { month: 'Окт 2025', income: 4600, mileage: 16800, rides: 970 },
      { month: 'Ноя 2025', income: 5000, mileage: 17500, rides: 1020 },
      { month: 'Дек 2025', income: 5300, mileage: 18200, rides: 1060 },
      { month: 'Янв 2026', income: 4800, mileage: 17000, rides: 980 },
      { month: 'Фев 2026', income: 5100, mileage: 17600, rides: 1010 },
      { month: 'Мар 2026', income: 5500, mileage: 18400, rides: 1070 },
    ],
  },
];

export const MOCK_PORTFOLIO: PortfolioHolding[] = [
  {
    carId: '1',
    car: CARS[0],
    tokensHeld: 50,
    invested: 2500,
    earned: 480,
    pendingYield: 65,
  },
  {
    carId: '3',
    car: CARS[2],
    tokensHeld: 30,
    invested: 1650,
    earned: 310,
    pendingYield: 42,
  },
  {
    carId: '6',
    car: CARS[5],
    tokensHeld: 75,
    invested: 3150,
    earned: 520,
    pendingYield: 78,
  },
];
