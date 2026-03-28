/** Shared types for on-chain car data. */

export interface CarData {
  id: string;
  make: string;
  model: string;
  year: number;
  image: string;
  tokenPrice: number;
  totalTokens: number;
  soldTokens: number;
  apyPercent: string;
  dailyIncome: number | string;
  totalMileage?: number;
  totalRides: number;
  taxiPark: string;
  status: 'funding' | 'active' | 'completed';
  mint: string;
  specs?: {
    engine: string;
    transmission: string;
    fuelType: string;
  };
  yieldHistory?: {
    month: string;
    income: number;
    mileage: number;
    rides: number;
  }[];
}

/** For backward compat with components still importing from mock.ts */
export type Car = CarData;

export interface PortfolioHolding {
  carId: string;
  car: CarData;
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
