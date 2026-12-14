import type { DeliveryAddress } from "@/types/account";

/*
 * Development-only customer accounts (feature "admin" off). The mock admin
 * orders are placed by these customers, so the Customers screens show the
 * same orders. "demo" is the store's demo login (src/lib/api/auth.ts):
 * blocking it in the admin mock also stops its login.
 */

export type DevCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
  address: DeliveryAddress | null;
};

const FIRST = ["Rahim", "Nusrat", "Tanvir", "Farhana", "Sakib", "Mahmudul", "Sadia", "Arif", "Jannatul", "Imran", "Tahmina", "Rakibul"];
const LAST = ["Uddin", "Jahan", "Hasan", "Akter", "Ahmed", "Islam", "Rahman", "Hossain", "Ferdous", "Khan", "Sultana", "Chowdhury"];
const PLACES: [string, string][] = [
  ["Dhaka", "Mirpur"], ["Dhaka", "Dhanmondi"], ["Dhaka", "Uttara"], ["Chattogram", "Agrabad"], ["Sylhet", "Zindabazar"],
  ["Khulna", "Sonadanga"], ["Rajshahi", "Shaheb Bazar"], ["Gazipur", "Tongi"],
];

/** Customers c1–c20 place the mock orders; c21–c24 joined recently and have none yet. */
export const DEV_CUSTOMER_COUNT = 24;
export const DEV_ORDERING_CUSTOMERS = 20;

const DAY = 86_400_000;

function build(): DevCustomer[] {
  // Dates relative to the first call, so "joined in the last 7 days" keeps working.
  const now = Date.now();
  const list: DevCustomer[] = [
    {
      id: "demo",
      name: "Demo Customer",
      email: "demo@mmtechnology.test",
      phone: "01700000000",
      joinedAt: "2026-01-01T06:00:00.000Z",
      address: null,
    },
  ];
  for (let i = 1; i <= DEV_CUSTOMER_COUNT; i++) {
    // Every name different: each first name twice (i, i + 12), with a different last name.
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 5 + Math.floor(i / FIRST.length)) % LAST.length];
    const [district, area] = PLACES[i % PLACES.length];
    const phone = `01${3 + (i % 7)}${String(10_000_000 + i * 3_571_429).slice(-8)}`;
    // c1–c20 joined 45–200 days ago (before their first order); c21–c24 in the last week.
    const daysAgo = i <= DEV_ORDERING_CUSTOMERS ? 45 + ((i * 37) % 155) : (i - DEV_ORDERING_CUSTOMERS) * 1.5;
    list.push({
      id: `c${i}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`,
      phone,
      joinedAt: new Date(now - daysAgo * DAY).toISOString(),
      address: i % 3 === 0 ? null : { name: `${first} ${last}`, phone, district, area, address: `House ${i + 3}, Road ${(i % 9) + 1}` },
    });
  }
  return list;
}

type Store = {
  customers: DevCustomer[];
  blocked: Map<string, { reason: string; by: string; at: string }>;
};
const STORE_VERSION = 2;
const globalStore = globalThis as typeof globalThis & { __mmDevCustomers?: Store & { version: number } };

function store(): Store {
  if (globalStore.__mmDevCustomers?.version !== STORE_VERSION) {
    globalStore.__mmDevCustomers = { version: STORE_VERSION, customers: build(), blocked: new Map() };
  }
  return globalStore.__mmDevCustomers;
}

export const devCustomers = () => store().customers;
export const devCustomer = (id: string) => store().customers.find((customer) => customer.id === id);
export const devBlocks = () => store().blocked;

/** Whether the development store should refuse this account (blocked in the admin mock). */
export function isDevCustomerBlocked(id: string): boolean {
  return globalStore.__mmDevCustomers?.blocked.has(id) ?? false;
}
