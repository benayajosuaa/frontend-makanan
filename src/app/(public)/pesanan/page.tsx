import { OrderList } from "@/components/api/orders";
import NavigationBar from "@/components/navbar";
export default function Page() {
  return (
    <div className="customer-orders-page">
      <NavigationBar />
      <OrderList />
    </div>
  );
}
