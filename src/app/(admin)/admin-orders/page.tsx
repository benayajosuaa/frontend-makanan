// The shared admin guard waits for a browser session before rendering this page.
// This segment cannot participate in prerendered instant-navigation validation.
export const instant = false;

import { OrderList } from "@/components/api/orders";
export default function Page() {
  return <OrderList admin />;
}
