"use client";

import { Gift, Printer } from "lucide-react";
import { Order } from "@/lib/types";
import { formatDateTime, formatINR } from "@/lib/constants";

export function ReceiptView({
  order,
  showPrintButton = true,
}: {
  order: Omit<Order, "otp_code"> & { otp_code?: string };
  showPrintButton?: boolean;
}) {
  return (
    <div className="print-receipt mx-auto w-full max-w-xl rounded-2xl border border-earth-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-start justify-between border-b border-dashed border-earth-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta-50 text-terracotta-600">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-earth-900">
              Crafts of Joy
            </h2>
            <p className="text-xs text-earth-600">
              Official Order Receipt · No Online Payment
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-earth-600">
            Order Code
          </p>
          <p className="font-mono text-base font-bold text-terracotta-700">
            {order.order_code}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 py-5 text-sm border-b border-earth-100">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-earth-600">
            Date & Time
          </p>
          <p className="mt-1 font-medium text-earth-900">
            {formatDateTime(order.otp_verified_at || order.created_at)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-earth-600">
            Stall / Mess
          </p>
          <p className="mt-1 font-medium text-earth-900">{order.mess}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-earth-600">
            Buyer (Account Deduction)
          </p>
          <p className="mt-1 font-medium text-earth-900">{order.buyer_name}</p>
          <p className="text-xs text-earth-600">{order.buyer_id}</p>
          <p className="text-xs text-earth-600">{order.buyer_phone}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-earth-600">
            Recipient
          </p>
          {order.is_self_gift ? (
            <p className="mt-1 font-medium text-emerald-700">
              Self-Gift (Collect now at {order.mess})
            </p>
          ) : (
            <>
              <p className="mt-1 font-medium text-earth-900">
                {order.recipient_name}
              </p>
              <p className="text-xs text-earth-600">
                Hostel: {order.recipient_hostel}
              </p>
              <p className="text-xs text-earth-600">{order.recipient_id}</p>
            </>
          )}
        </div>
      </div>

      <div className="py-5 border-b border-earth-100">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-earth-600">
          Items Ordered
        </p>
        <div className="space-y-2.5">
          {order.items.map((item) => (
            <div
              key={item.product_id}
              className="flex items-center justify-between text-sm"
            >
              <div>
                <p className="font-medium text-earth-900">{item.name}</p>
                <p className="text-xs text-earth-600">
                  {formatINR(item.price)} × {item.quantity}
                </p>
              </div>
              <p className="font-semibold text-earth-900">
                {formatINR(item.price * item.quantity)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-5">
        <div>
          <p className="text-xs text-earth-600">
            Status:{" "}
            <span className="font-semibold text-earth-900">{order.status}</span>
          </p>
          <p className="text-[11px] text-earth-600 mt-0.5">
            Amount will be deducted from buyer&apos;s campus account.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-earth-600">
            Total
          </p>
          <p className="font-display text-2xl font-bold text-terracotta-700">
            {formatINR(order.subtotal)}
          </p>
        </div>
      </div>

      {showPrintButton && (
        <div className="no-print mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>
        </div>
      )}
    </div>
  );
}
