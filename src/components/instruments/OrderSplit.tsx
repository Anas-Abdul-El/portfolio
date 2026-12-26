"use client";

import { useState } from "react";
import { splitOrder, type Product } from "@/lib/order-split";
import styles from "./OrderSplit.module.css";

/** The demo stores and prices from the project's own seed file. */
const PRODUCTS: Product[] = [
  { id: 1, name: "Mechanical keyboard", price: 50, store: "Tech Store" },
  { id: 2, name: "Gaming mouse", price: 30, store: "Tech Store" },
  { id: 3, name: "Gaming headset", price: 80, store: "Audio Store" },
  { id: 4, name: "Bluetooth speaker", price: 60, store: "Audio Store" },
  { id: 5, name: "USB-C cable", price: 15, store: "Accessories Store" },
];
const STORES = [...new Set(PRODUCTS.map((p) => p.store))];

/** Pick products and see how the API divides the order. */
export function OrderSplit() {
  const [cart, setCart] = useState<ReadonlySet<number>>(new Set([1, 3]));
  const order = splitOrder(PRODUCTS.filter((p) => cart.has(p.id)));
  const empty = cart.size === 0;

  const toggle = (id: number) => {
    const next = new Set(cart);
    if (!next.delete(id)) next.add(id);
    setCart(next);
  };

  return (
    <figure className={styles.figure}>
      <div className={styles.master} role="status">
        <p className={styles.kicker}>Master order</p>
        {empty ? (
          <p className={styles.empty}>Pick a product below. The API refuses an order with no items.</p>
        ) : (
          <>
            <p className={styles.total}>{order.totalPayable}</p>
            <p className={styles.sum}>
              {order.itemTotal} for items, {order.deliveryFee} for delivery from{" "}
              {order.subOrders.length === 1 ? "one store" : `${order.subOrders.length} stores`},{" "}
              {order.platformFee} platform fee
            </p>
          </>
        )}
      </div>

      <svg className={styles.lines} viewBox="0 0 900 110" preserveAspectRatio="none" aria-hidden="true">
        {STORES.map((store, i) => (
          <path
            key={store}
            data-on={order.subOrders.some((s) => s.store === store) || undefined}
            d={`M150 0C150 70 ${150 + i * 300} 40 ${150 + i * 300} 110`}
          />
        ))}
      </svg>

      <div className={styles.stores}>
        {STORES.map((store) => (
          <fieldset key={store} data-on={order.subOrders.some((s) => s.store === store) || undefined}>
            <legend>{store}</legend>
            {PRODUCTS.filter((p) => p.store === store).map((p) => (
              <label key={p.id}>
                <input type="checkbox" checked={cart.has(p.id)} onChange={() => toggle(p.id)} />
                <span>{p.name}</span>
                <span>{p.price}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </figure>
  );
}
