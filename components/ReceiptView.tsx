"use client";

import { Printer } from "lucide-react";
import { Button, Panel } from "@/components/ui";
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
    <Panel className="print-receipt mx-auto w-full max-w-[680px] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/[0.16] pb-6">
        <div>
          <h2 className="font-display text-subheading font-semibold text-ink">
            Crafts of Joy
          </h2>
          <p className="mt-1 text-small text-ink-2">Official order receipt</p>
        </div>
        <div className="sm:text-right">
          <p className="text-small text-ink-2">Order code</p>
          <p className="text-body font-bold text-accent-text print:text-black">
            {order.order_code}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 border-b border-ink/[0.16] py-6 text-body sm:grid-cols-2">
        <div>
          <p className="text-small font-semibold text-ink-2">Date and time</p>
          <p className="mt-1 font-medium text-ink">
            {formatDateTime(order.otp_verified_at || order.created_at)}
          </p>
        </div>
        <div>
          <p className="text-small font-semibold text-ink-2">Stall or mess</p>
          <p className="mt-1 font-medium text-ink">{order.mess}</p>
        </div>
        <div>
          <p className="text-small font-semibold text-ink-2">Buyer</p>
          <p className="mt-1 font-medium text-ink">{order.buyer_name}</p>
          <p className="text-small text-ink-2">{order.buyer_id}</p>
          <p className="text-small text-ink-2">{order.buyer_phone}</p>
        </div>
        <div>
          <p className="text-small font-semibold text-ink-2">Recipient</p>
          {order.is_self_gift ? (
            <p className="mt-1 font-semibold text-success-text print:text-black">
              Gift to myself: collect at {order.mess}
            </p>
          ) : (
            <>
              <p className="mt-1 font-medium text-ink">
                {order.recipient_name}
              </p>
              <p className="text-small text-ink-2">
                Hostel: {order.recipient_hostel}
              </p>
              <p className="text-small text-ink-2">{order.recipient_id}</p>
            </>
          )}
        </div>
      </div>

      <div className="border-b border-ink/[0.16] py-6">
        <p className="mb-3 text-small font-semibold text-ink-2">
          Items ordered
        </p>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div
              key={item.product_id}
              className="flex items-center justify-between gap-4 text-body"
            >
              <div>
                <p className="font-semibold text-ink">{item.name}</p>
                <p className="text-small text-ink-2">
                  {formatINR(item.price)} x {item.quantity}
                </p>
              </div>
              <p className="font-semibold tabular-nums text-ink">
                {formatINR(item.price * item.quantity)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
        <div>
          <p className="text-small text-ink-2">
            Status: <span className="font-bold text-ink">{order.status}</span>
          </p>
          <p className="mt-1 text-small text-ink-2">
            Amount deducted from your SWD account.
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-small text-ink-2">Total</p>
          <p className="font-display text-heading font-semibold tabular-nums text-accent-text print:text-black">
            {formatINR(order.subtotal)}
          </p>
        </div>
      </div>

      {showPrintButton && (
        <div className="no-print mt-8 flex justify-center">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            Print receipt
          </Button>
        </div>
      )}
    </Panel>
  );
}
