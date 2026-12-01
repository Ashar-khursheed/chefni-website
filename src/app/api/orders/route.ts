import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { createOrder, getOrderByNumber, listOrders } from "@/lib/store";
import type { OrderCustomer, PaymentMethod } from "@/lib/store-types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber");
  const phone = searchParams.get("phone");

  // Public customer order lookup by orderNumber + phone
  if (orderNumber) {
    const order = await getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (phone) {
      const cleanInput = phone.replace(/\D/g, "").slice(-7);
      const cleanOrder = order.customer.phone.replace(/\D/g, "").slice(-7);
      if (!cleanInput || cleanInput !== cleanOrder) {
        return NextResponse.json({ error: "Phone number does not match this order." }, { status: 403 });
      }
      return NextResponse.json({ order });
    }
    // If no phone supplied, require admin
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Please provide your phone number to track this order." }, { status: 400 });
    }
    return NextResponse.json({ order });
  }

  // Listing all orders requires admin
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await listOrders();
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      customer?: OrderCustomer;
      items?: Array<{ productId: string; quantity: number }>;
      paymentMethod?: PaymentMethod;
      couponCode?: string;
    };

    if (!body.customer?.name?.trim() || !body.customer?.phone?.trim() || !body.customer?.address?.trim()) {
      return NextResponse.json(
        { error: "Please provide your name, phone number, and delivery address." },
        { status: 400 },
      );
    }

    const order = await createOrder({
      customer: body.customer,
      items: body.items ?? [],
      paymentMethod: body.paymentMethod ?? "cod",
      couponCode: body.couponCode,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not place order." },
      { status: 400 },
    );
  }
}
