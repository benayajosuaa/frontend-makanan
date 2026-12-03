// The shared admin guard waits for a browser session before rendering this page.
// This segment cannot participate in prerendered instant-navigation validation.
export const instant = false;

import { OrderDetail } from "@/components/api/orders";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetail id={id} admin />;
}
