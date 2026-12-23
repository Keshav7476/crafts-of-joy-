"use client";

import { Gift, Printer } from "lucide-react";
import { Button } from "@/components/ui";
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
    <div className="print-receipt mx-auto w-full max-w-xl rounded-3xl border border-wood-200 bg-white p-6 shadow-soft sm:p-8">
      <div className="flex items-start justify-between border-b border-dashed border-wood-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sakura-200/60 text-sakura-600 print:bg-white print:border print:border-wood-200">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-2xl text-wood-900">
              Crafts of Joy
            </h2>
            <p className="text-xs text-wood-700">
              Official Order Receipt · No Online Payment
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
            Order Code
          </p>
          <p className="font-mono text-base font-semibold text-sakura-600">
            {order.order_code}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 py-5 text-sm border-b border-wood-200/70 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
            Date &amp; Time
          </p>
          <p className="mt-1 font-medium text-wood-900">
            {formatDateTime(order.otp_verified_at || order.created_at)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
            Stall / Mess
          </p>
          <p className="mt-1 font-medium text-wood-900">{order.mess}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
            Buyer (Account Deduction)
          </p>
          <p className="mt-1 font-medium text-wood-900">{order.buyer_name}</p>
          <p className="text-xs text-wood-700">{order.buyer_id}</p>
          <p className="text-xs text-wood-700">{order.buyer_phone}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
            Recipient
          </p>
          {order.is_self_gift ? (
            <p className="mt-1 font-medium text-success">
              Self-Gift (Collect now at {order.mess})
            </p>
          ) : (
            <>
              <p className="mt-1 font-medium text-wood-900">
                {order.recipient_name}
              </p>
              <p className="text-xs text-wood-700">
                Hostel: {order.recipient_hostel}
              </p>
              <p className="text-xs text-wood-700">{order.recipient_id}</p>
            </>
          )}
        </div>
      </div>

      <div className="py-5 border-b border-wood-200/70">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-wood-700">
          Items Ordered
        </p>
        <div className="space-y-2.5">
          {order.items.map((item) => (
            <div
              key={item.product_id}
              className="flex items-center justify-between text-sm"
            >
              <div>
                <p className="font-medium text-wood-900">{item.name}</p>
                <p className="text-xs text-wood-700">
                  {formatINR(item.price)} × {item.quantity}
                </p>
              </div>
              <p className="font-semibold text-wood-900">
                {formatINR(item.price * item.quantity)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
        <div>
          <p className="text-xs text-wood-700">
            Status:{" "}
            <span className="font-semibold text-wood-900">{order.status}</span>
          </p>
          <p className="text-[11px] text-wood-700 mt-0.5">
            The amount will be deducted from SWD account.
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-wood-700">
            Total
          </p>
          <p className="font-display text-3xl text-sakura-600">
            {formatINR(order.subtotal)}
          </p>
        </div>
      </div>

      {showPrintButton && (
        <div className="no-print mt-6 flex justify-center">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Receipt
          </Button>
        </div>
      )}
    </div>
  );
}
