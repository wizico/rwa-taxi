// Types shared across modules

export interface YandexOrderData {
  order_id: string;
  park_id: string;
  driver_id: string;
  car_id: string;
  status: string;
  price: number;
  created_at: string;
  ended_at: string;
}

export interface YandexTransactionData {
  id: string;
  park_id: string;
  driver_profile_id: string;
  category_id: string;
  category_name: string;
  amount: string;
  currency_code: string;
  description: string;
  event_at: string;
}

export interface CarOracleData {
  carId: string;
  make: string;
  model: string;
  year: number;
  totalIncome: number;
  totalMileage: number;
  totalRides: number;
  dailyIncome: number;
  apyPercent: number;
  lastUpdated: string;
  status: 'funding' | 'active' | 'completed';
  tokenPrice: number;
  totalTokens: number;
  soldTokens: number;
}

export interface YieldDistribution {
  carId: string;
  period: string;
  grossIncome: number;
  netIncome: number;
  yieldPerToken: number;
  totalTokens: number;
}

export interface PlatformStats {
  totalFleetValue: number;
  activeInvestors: number;
  avgApy: number;
  carsTokenized: number;
  totalYieldPaid: number;
}
