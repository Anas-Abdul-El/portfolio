/**
 * Model of the checkout transaction in the Bookstore API: the same steps in the same order.
 * https://github.com/Anas-Abdul-El/books-store-with-caching/blob/main/src/repo/order.repo.ts
 */
export interface Line {
  title: string;
  price: number;
  stock: number;
  quantity: number;
}

export type Scenario = "ok" | "short" | "crash";

export const STEPS = [
  { id: "load", label: "Read the cart and current book prices", writes: false },
  { id: "stock", label: "Check every line against stock", writes: false },
  { id: "order", label: "Create the order", writes: true },
  { id: "items", label: "Create one order item per line", writes: true },
  { id: "decrement", label: "Decrement stock", writes: true },
  { id: "empty", label: "Empty the cart", writes: true },
] as const;

export interface Outcome {
  /** Index of the step that stops the transaction, or null when it commits. */
  stopsAt: number | null;
  message: string;
  stockAfter: number[];
  total: number | null;
}

export const cartFor = (scenario: Scenario): Line[] => [
  { title: "Book A", price: 18, stock: 6, quantity: 2 },
  { title: "Book B", price: 25, stock: scenario === "short" ? 1 : 4, quantity: 3 },
];

export function checkout(lines: readonly Line[], scenario: Scenario): Outcome {
  const untouched = lines.map((l) => l.stock);
  const short = lines.find((l) => l.quantity > l.stock);
  if (short)
    return {
      stopsAt: 1,
      message: `${short.title} has ${short.stock} left and the cart asks for ${short.quantity}. Nothing was written.`,
      stockAfter: untouched,
      total: null,
    };
  if (scenario === "crash")
    return {
      stopsAt: 4,
      message: "The connection dropped after the order was created. PostgreSQL undid every write.",
      stockAfter: untouched,
      total: null,
    };
  return {
    stopsAt: null,
    message: "Committed. The order, its items, the stock and the cart all changed together.",
    stockAfter: lines.map((l) => l.stock - l.quantity),
    total: lines.reduce((sum, l) => sum + l.price * l.quantity, 0),
  };
}
