"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui";
import { Order } from "@/lib/types";
import { formatDateTime, formatINR } from "@/lib/constants";

function getStatusColorClass(status: string): string {
  if (status === "Delivered") return "text-success";
  if (status === "Placed") return "text-ink";
  if (status === "Cancelled") return "text-danger";
  return "text-ink-2";
}

export function ReceiptView({
  order,
  showPrintButton = true,
}: {
  order: Omit<Order, "otp_code"> & { otp_code?: string };
  showPrintButton?: boolean;
}) {
  return (
    <div className="print-receipt mx-auto w-full max-w-xl bg-white px-5 py-6 sm:px-8 sm:py-7 text-ink">
      {/* Compact Header: Nirmaan (left), Title (center), JOGW (right) */}
      <div className="flex items-center justify-between gap-3 border-b hairline-divider pb-4">
        <img
          src="/logos/nirmaan-logo.png"
          alt="Nirmaan.org"
          className="h-9 sm:h-10 w-auto shrink-0 object-contain"
        />

        <div className="min-w-0 text-center">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-ink">
            Crafts of Joy
          </h2>
          <p className="text-small text-ink-2">
            Official Order Receipt
          </p>
        </div>

        <img
          src="/logos/jogw-logo.png"
          alt="JOGW, Joy of Giving Week"
          className="h-9 sm:h-11 w-auto shrink-0 object-contain"
        />
      </div>

      {/* Flat Order Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-b hairline-divider py-3 text-small">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="text-ink-2">Order:</span>{" "}
            <strong className="font-semibold text-accent-text">
              {order.order_code}
            </strong>
          </span>
          <span>
            <span className="text-ink-2">Status:</span>{" "}
            <strong className={`font-semibold ${getStatusColorClass(order.status)}`}>
              {order.status}
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-2">
          <span>
            <span>Date:</span>{" "}
            <span className="font-semibold text-ink">
              {formatDateTime(order.otp_verified_at || order.created_at)}
            </span>
          </span>
          <span>
            <span>Stall:</span>{" "}
            <strong className="font-semibold text-ink">{order.mess}</strong>
          </span>
        </div>
      </div>

      {/* Buyer & Recipient */}
      <div className="grid grid-cols-1 gap-4 border-b hairline-divider py-4 text-small sm:grid-cols-2 sm:gap-6">
        <div>
          <p className="text-small font-semibold text-ink-2">Buyer</p>
          <p className="mt-0.5 font-bold text-ink leading-snug">
            {order.buyer_name}
          </p>
          <p className="text-small text-ink-2">{order.buyer_id}</p>
          <p className="text-small text-ink-2">{order.buyer_phone}</p>
        </div>

        <div>
          <p className="text-small font-semibold text-ink-2">Recipient</p>
          {order.is_self_gift ? (
            <p className="mt-0.5 font-semibold text-success">
              Self-gift (collect now at {order.mess})
            </p>
          ) : (
            <>
              <p className="mt-0.5 font-bold text-ink leading-snug">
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

      {/* Items Table */}
      <div className="pt-4">
        <table className="w-full text-left text-small">
          <thead>
            <tr className="border-b hairline-divider text-ink-2">
              <th className="pb-2 pr-2 font-bold">Item</th>
              <th className="pb-2 px-2 text-center font-bold">Qty</th>
              <th className="pb-2 px-2 text-right font-bold">Price</th>
              <th className="pb-2 pl-2 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.product_id} className="border-b hairline-divider">
                <td className="py-2 pr-2 font-semibold text-ink leading-snug">
                  {item.name}
                </td>
                <td className="py-2 px-2 text-center tabular-nums text-ink-2">
                  {item.quantity}
                </td>
                <td className="py-2 px-2 text-right tabular-nums text-ink-2">
                  {formatINR(item.price)}
                </td>
                <td className="py-2 pl-2 text-right font-bold tabular-nums text-ink">
                  {formatINR(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Total & SWD Note */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-4">
        <p className="text-small text-ink-2">
          The amount will be deducted from SWD account.
        </p>
        <div className="text-right">
          <p className="text-small font-semibold text-ink-2">Total</p>
          <p className="font-display text-3xl font-semibold leading-none tabular-nums text-accent-text mt-0.5">
            {formatINR(order.subtotal)}
          </p>
        </div>
      </div>

      {/* Clean Samruddhi Attribution Footer */}
      <div className="mt-5 border-t hairline-divider pt-4 text-center">
        <p className="text-small text-ink-2 leading-relaxed">
          Handcrafted by{" "}
          <img
            src="/logos/samruddhi-logo-inline.png"
            alt="Samruddhi"
            className="mx-0.5 inline-block h-[1.15em] w-auto align-[-0.14em]"
          />{" "}
          SHG women, Nirmaan, BITS Pilani K.K. Birla Goa Chapter.
        </p>
        <p className="mt-0.5 text-small text-ink-2">
          Nirmaan Goa Chapter (NGO), Joy of Giving Week (JOGW).
        </p>
      </div>

      {showPrintButton && (
        <div className="no-print mt-6 flex justify-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
          >
            Print receipt
          </Button>
        </div>
      )}
    </div>
  );
}
