/**
 * The splitting and fee rules of the Multi-Vendor Order API.
 * https://github.com/Anas-Abdul-El/Multi-Vendor-Order-api/blob/main/src/modules/orders/order.service.ts
 */
export interface Product {
  id: number;
  name: string;
  price: number;
  store: string;
}

export const DELIVERY_BASE = 25;
export const DELIVERY_PER_EXTRA_STORE = 10;
export const PLATFORM_FEE = 5;

export function splitOrder(items: readonly Product[]) {
  const byStore = new Map<string, Product[]>();
  for (const item of items) byStore.set(item.store, [...(byStore.get(item.store) ?? []), item]);

  const itemTotal = items.reduce((sum, i) => sum + i.price, 0);
  const deliveryFee = DELIVERY_BASE + Math.max(0, byStore.size - 1) * DELIVERY_PER_EXTRA_STORE;
  return {
    subOrders: [...byStore].map(([store, lines]) => ({ store, lines })),
    itemTotal,
    deliveryFee,
    platformFee: PLATFORM_FEE,
    totalPayable: itemTotal + deliveryFee + PLATFORM_FEE,
  };
}
