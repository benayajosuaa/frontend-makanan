export type Attempt = { payload: string; key: string };
export function orderAttempt(
  payload: string,
  previous: Attempt | null,
  makeKey: () => string,
): Attempt {
  return previous?.payload === payload ? previous : { payload, key: makeKey() };
}
export type OrderState = {
  order_status: string;
  payment_status: string;
  requires_review?: boolean;
};
export function canShowPickup(order: OrderState): boolean {
  return (
    order.payment_status === "paid" &&
    !order.requires_review &&
    ["paid", "preparing", "ready"].includes(order.order_status)
  );
}
export function nextAdminStatus(
  order: OrderState,
): "preparing" | "ready" | null {
  if (order.payment_status !== "paid" || order.requires_review) return null;
  if (order.order_status === "paid") return "preparing";
  if (order.order_status === "preparing") return "ready";
  return null;
}
