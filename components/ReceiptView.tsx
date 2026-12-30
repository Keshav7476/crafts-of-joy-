"use client";

import { Printer } from "lucide-react";
import { Order } from "@/lib/types";
import { formatDateTime, formatINR } from "@/lib/constants";

function getStatusColorClass(status: string): string {
  if (status === "Delivered") return "text-emerald-700";
  if (status === "Placed") return "text-amber-700";
  if (status === "Cancelled") return "text-red-700";
  return "text-earth-700";
}

export function ReceiptView({
  order,
  showPrintButton = true,
}: {
  order: Omit<Order, "otp_code"> & { otp_code?: string };
  showPrintButton?: boolean;
}) {
  return (
    <div className="print-receipt mx-auto w-full max-w-xl bg-white px-5 py-6 sm:px-8 sm:py-7 text-earth-900">
      {/* Compact Header: Nirmaan (left) · Title (center) · JOGW (right) */}
      <div className="flex items-center justify-between gap-3 border-b border-earth-300 pb-3.5">
        <img
          src="/logos/nirmaan-logo.png"
          alt="Nirmaan.org"
          className="h-9 sm:h-10 w-auto shrink-0 object-contain"
        />

        <div className="min-w-0 text-center">
          <h2 className="font-display text-lg sm:text-2xl font-bold leading-tight text-earth-900">
            Crafts of Joy
          </h2>
          <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-widest text-earth-600">
            Official Order Receipt
          </p>
        </div>

        <img
          src="/logos/jogw-logo.png"
          alt="JOGW — Joy of Giving Week"
          className="h-9 sm:h-11 w-auto shrink-0 object-contain"
        />
      </div>

      {/* Flat Order Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-b border-earth-200 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="text-earth-600">Order:</span>{" "}
            <strong className="font-mono text-terracotta-700">
              {order.order_code}
            </strong>
          </span>
          <span>
            <span className="text-earth-600">Status:</span>{" "}
            <strong className={getStatusColorClass(order.status)}>
              {order.status}
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-earth-700">
          <span>
            <span className="text-earth-600">Date:</span>{" "}
            <span className="font-medium text-earth-900">
              {formatDateTime(order.otp_verified_at || order.created_at)}
            </span>
          </span>
          <span>
            <span className="text-earth-600">Stall:</span>{" "}
            <strong className="text-earth-900">{order.mess}</strong>
          </span>
        </div>
      </div>

      {/* Buyer & Recipient (clean two-column typography, no boxes) */}
      <div className="grid grid-cols-1 gap-4 border-b border-earth-200 py-3.5 text-sm sm:grid-cols-2 sm:gap-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-earth-600">
            Buyer
          </p>
          <p className="mt-0.5 font-semibold text-earth-900 leading-snug">
            {order.buyer_name}
          </p>
          <p className="text-xs font-mono text-earth-700">{order.buyer_id}</p>
          <p className="text-xs text-earth-600">{order.buyer_phone}</p>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-earth-600">
            Recipient
          </p>
          {order.is_self_gift ? (
            <p className="mt-0.5 text-sm font-semibold text-emerald-700">
              Self-Gift (Collect now at {order.mess})
            </p>
          ) : (
            <>
              <p className="mt-0.5 font-semibold text-earth-900 leading-snug">
                {order.recipient_name}
              </p>
              <p className="text-xs text-earth-700">
                Hostel: {order.recipient_hostel}
              </p>
              <p className="text-xs font-mono text-earth-600">
                {order.recipient_id}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Items Table (clean hairlines only, no surrounding box) */}
      <div className="pt-3.5">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-earth-200 text-[10px] font-bold uppercase tracking-wider text-earth-600">
              <th className="pb-2 pr-2 font-bold">Item</th>
              <th className="pb-2 px-2 text-center font-bold">Qty</th>
              <th className="pb-2 px-2 text-right font-bold">Price</th>
              <th className="pb-2 pl-2 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.product_id} className="border-b border-earth-100">
                <td className="py-2 pr-2 font-medium text-earth-900 leading-snug">
                  {item.name}
                </td>
                <td className="py-2 px-2 text-center tabular-nums text-earth-700">
                  {item.quantity}
                </td>
                <td className="py-2 px-2 text-right tabular-nums text-earth-600">
                  {formatINR(item.price)}
                </td>
                <td className="py-2 pl-2 text-right font-semibold tabular-nums text-earth-900">
                  {formatINR(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Total & SWD Note */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-3.5">
        <p className="text-[11px] text-earth-600">
          The amount will be deducted from SWD account.
        </p>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-widest text-earth-600">
            Total
          </p>
          <p className="font-display text-2xl font-bold leading-none tabular-nums text-terracotta-700 mt-0.5">
            {formatINR(order.subtotal)}
          </p>
        </div>
      </div>

      {/* Clean Samruddhi Attribution Footer (no box) */}
      <div className="mt-5 border-t border-earth-200 pt-3.5 text-center">
        <p className="text-[11px] text-earth-600 leading-relaxed">
          Handcrafted by{" "}
          <img
            src="/logos/samruddhi-logo-inline.png"
            alt="Samruddhi"
            className="mx-0.5 inline-block h-[1.15em] w-auto align-[-0.14em]"
          />{" "}
          SHG women &middot; Nirmaan, BITS Pilani K.K. Birla Goa Chapter
        </p>
        <p className="mt-0.5 text-[10px] text-earth-600/80">
          Nirmaan Goa Chapter (NGO) &middot; Joy of Giving Week (JOGW)
        </p>
      </div>

      {showPrintButton && (
        <div className="no-print mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary text-xs py-2"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Receipt
          </button>
        </div>
      )}
    </div>
  );
}
