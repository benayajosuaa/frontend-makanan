import { OrderList } from "@/components/api/orders";

export const instant = false;

export default function DashboardAdmin() {
  return <OrderList admin />;
}
