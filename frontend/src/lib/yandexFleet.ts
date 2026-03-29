export interface YandexStats {
  incomeIncrement: number; // In Lamports (1 USD = 1,000,000,000, assume 1 RUB = 0.01 USD = 10,000,000 Lamports for demo)
  mileageIncrement: number; // in km
  ridesIncrement: number; // count
}

/**
 * Deterministic pseudo-random number generator
 * Seeded by string (e.g. license plate + date)
 */
function seededRandom(seedStr: string) {
  let h = 0xdeadbeef;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 2654435761);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h ^= h >>> 13;
  return function() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
}

// Request memoization to prevent 429 Rate Limits from Yandex
let ordersCache: { data: any[]; timestamp: number } | null = null;
let ordersFetchPromise: Promise<any[]> | null = null;

export class YandexFleetService {
  static normalizePlate(plate: string | undefined): string {
    if (!plate) return '';
    // Убираем пробелы, приводим к верхнему регистру
    let p = plate.toUpperCase().replace(/\s+/g, '');
    // Заменяем популярные кириллические буквы на латиницу (АВЕКМНОРСТУХ)
    const map: Record<string, string> = {
      'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H',
      'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'У': 'Y', 'Х': 'X'
    };
    return p.split('').map(char => map[char] || char).join('');
  }

  static async fetchAllPreviousDayOrders(parkId: string, clientId: string, apiKey: string): Promise<any[]> {
    // Return cached orders if fetched within the last 5 minutes
    if (ordersCache && Date.now() - ordersCache.timestamp < 5 * 60 * 1000) {
      return ordersCache.data;
    }
    
    // If a request is already in flight, return the same promise to prevent deduplication
    if (ordersFetchPromise) {
      return ordersFetchPromise;
    }

    ordersFetchPromise = (async () => {
      try {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const start = new Date(yesterday.setHours(0, 0, 0, 0)).toISOString();
        const end = new Date(yesterday.setHours(23, 59, 59, 999)).toISOString();

        let allOrders: any[] = [];
        let hasMore = true;
        let cursor = undefined;

        console.log(`[YandexFleet] Connecting to external Fleet API for Park ID: ${parkId}`);

        while (hasMore) {
          const body: any = {
            query: {
              park: {
                id: parkId,
                order: { booked_at: { from: start, to: end }, status: 'complete' }
              }
            },
            limit: 500
          };
          if (cursor) body.cursor = cursor;

          const response = await fetch('https://fleet-api.taxi.yandex.net/v1/parks/orders/list', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Client-ID': clientId,
              'X-API-Key': apiKey,
            },
            body: JSON.stringify(body)
          });

          if (response.status === 429) {
            console.warn(`[YandexFleet] 429 Too Many Requests. Backing off for 5 seconds...`);
            await new Promise(r => setTimeout(r, 5000));
            continue; // Retry the same request
          }

          if (!response.ok) {
            const errData = await response.text();
            throw new Error(`Yandex API Error ${response.status}: ${errData}`);
          }

          const data = await response.json();
          if (data.orders) {
            allOrders = allOrders.concat(data.orders);
          }
          if (data.cursor) {
            cursor = data.cursor;
            // Introduce a small anti-rate-limit delay between pagination requests
            await new Promise(r => setTimeout(r, 1000));
          } else {
            hasMore = false;
          }
        }

        console.log(`[YandexFleet] Memoized ${allOrders.length} Yandex Fleet orders.`);
        ordersCache = { data: allOrders, timestamp: Date.now() };
        return allOrders;
      } finally {
        ordersFetchPromise = null;
      }
    })();

    return ordersFetchPromise;
  }

  /**
   * Fetches the incremental stats for a given license plate for the **previous day**.
   */
  static async getIncrementalStats(licensePlate: string): Promise<YandexStats> {
    const parkId = process.env.NEXT_PUBLIC_YANDEX_PARK_ID;
    const clientId = process.env.NEXT_PUBLIC_YANDEX_CLIENT_ID;
    const apiKey = process.env.YANDEX_API_KEY;

    // Real API Integration
    if (parkId && clientId && apiKey) {
      try {
        const allOrders = await this.fetchAllPreviousDayOrders(parkId, clientId, apiKey);
        const targetPlate = this.normalizePlate(licensePlate);

        // Filter for our specific car
        const carOrders = allOrders.filter(order => {
          const orderPlate = this.normalizePlate(order.car?.license?.number);
          return orderPlate === targetPlate;
        });

        console.log(`[YandexFleet] Found ${carOrders.length} orders for car [${licensePlate}].`);

        let totalIncomeKzt = 0;
        let totalMileageMeters = 0;

        // NET_INCOME_FACTOR: deduct 22% Yandex commission + 2% transaction costs
        // We push net driver earnings to the blockchain, not gross passenger fares
        const NET_INCOME_FACTOR = 0.76;

        for (const order of carOrders) {
          const grossPrice = parseFloat(order.price || '0');
          totalIncomeKzt += grossPrice * NET_INCOME_FACTOR;
          totalMileageMeters += parseFloat(order.mileage || '0');
        }

        // Dynamic conversion: KZT -> SOL -> Lamports
        let solKzt = 100_000; // fallback
        try {
          const bRes = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDT');
          const bData = await bRes.json();
          solKzt = parseFloat(bData.price) * 500; // rough 1 USD = 500 KZT
        } catch (e) {
          console.warn('[YandexFleet] Failed to fetch Binance rate, using fallback SOL/KZT');
        }

        const incomeSol = totalIncomeKzt / solKzt;
        const incomeLamports = Math.floor(incomeSol * 1_000_000_000);
        const mileageIncrement = Math.floor(totalMileageMeters / 1000); // meters to km

        return {
          incomeIncrement: incomeLamports,
          mileageIncrement: mileageIncrement,
          ridesIncrement: carOrders.length,
        };
      } catch (err: any) {
        console.error(`[YandexFleet] Real API failed, falling back to simulation: ${err.message}`);
      }
    }

    // Fallback Simulation Mode (If credentials fail or are missing)
    const currentHour = new Date().toISOString().slice(0, 13);
    const rng = seededRandom(`${licensePlate}-fallback-${currentHour}`);
    const ridesIncrement = Math.floor(rng() * 3) + 1;
    const mileageIncrement = ridesIncrement * (Math.floor(rng() * 10) + 5);
    const incomeUsd = ridesIncrement * ((rng() * 5) + 3);

    return {
      incomeIncrement: Math.floor(incomeUsd * 1_000_000_000),
      mileageIncrement,
      ridesIncrement,
    };
  }
}
