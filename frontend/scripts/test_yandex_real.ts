import * as dotenv from 'dotenv';
dotenv.config();

const parkId = process.env.NEXT_PUBLIC_YANDEX_PARK_ID;
const clientId = process.env.NEXT_PUBLIC_YANDEX_CLIENT_ID;
const apiKey = process.env.YANDEX_API_KEY;

const BASE_URL = 'https://fleet-api.taxi.yandex.net';

async function fetchFromYandex(path: string, body: any) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-ID': clientId || '',
      'X-API-Key': apiKey || '',
    },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Yandex API Error ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function test() {
  console.log("Fetching vehicles...");
  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const start = new Date(yesterday.setHours(0,0,0,0)).toISOString();
    const end = new Date(yesterday.setHours(23,59,59,999)).toISOString();

    console.log(`Fetching orders from ${start} to ${end}`);
    const data = await fetchFromYandex('/v1/parks/orders/list', {
      query: { 
        park: { 
          id: parkId,
          order: { booked_at: { from: start, to: end }, status: 'complete' } 
        } 
      },
      limit: 5
    });
    
    console.log("Orders sample:", JSON.stringify(data.orders?.[0], null, 2));

  } catch(err) {
    console.error(err);
  }
}

test();
