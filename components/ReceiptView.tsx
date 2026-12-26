"use client";

import { Printer } from "lucide-react";
import { Order } from "@/lib/types";
import { formatDateTime, formatINR } from "@/lib/constants";

function getStatusBadgeClass(status: string): string {
  if (status === "Delivered") {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (status === "Placed") {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (status === "Cancelled") {
    return "bg-red-50 text-red-700 border-red-200";
  }
  return "bg-earth-100 text-earth-800 border-earth-200";
}

export function ReceiptView({
  order,
  showPrintButton = true,
}: {
  order: Omit<Order, "otp_code"> & { otp_code?: string };
  showPrintButton?: boolean;
}) {
  return (
    <div className="print-receipt mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-earth-200 bg-white shadow-md">
      {/* Top Festive Brand Accent Strip */}
      <div className="h-2 w-full bg-gradient-to-r from-terracotta-700 via-terracotta-500 to-saffron-500" />

      <div className="p-6 sm:p-8">
        {/* Partner Logos Header: Nirmaan (NGO) & JOGW (Event under Nirmaan) */}
        <div className="flex items-center justify-between gap-4 border-b border-earth-200 pb-5">
          <div className="flex flex-col items-start">
            <img
              src="/logos/nirmaan-logo.png"
              alt="Nirmaan.org"
              className="h-10 sm:h-12 w-auto object-contain"
            />
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-earth-600">
              NGO &middot; BITS Goa Chapter
            </span>
          </div>

          <div className="h-10 w-px bg-earth-200 hidden sm:block" />

          <div className="flex flex-col items-end">
            <img
              src="/logos/jogw-logo.png"
              alt="JOGW — Joy of Giving Week"
              className="h-12 sm:h-14 w-auto object-contain"
            />
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-earth-600">
              Joy of Giving Week
            </span>
          </div>
        </div>

        {/* Receipt Title & Order Code */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-earth-200 py-5">
          <div>
            <span className="inline-flex items-center rounded-full bg-terracotta-50 border border-terracotta-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-terracotta-700">
              Nirmaan &middot; JOGW Initiative
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-earth-900">
              Crafts of Joy
            </h2>
            <p className="text-xs font-medium text-earth-600">
              Official Order Receipt
            </p>
          </div>

          <div className="rounded-xl border border-earth-200 bg-cream/80 px-4 py-3 text-right min-w-[155px]">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-earth-600">
              Order Code
            </p>
            <p className="mt-0.5 font-mono text-lg font-extrabold tracking-wide text-terracotta-700">
              {order.order_code}
            </p>
            <span
              className={`mt-1.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getStatusBadgeClass(
                order.status
              )}`}
            >
              {order.status}
            </span>
          </div>
        </div>

        {/* Order Metadata Grid */}
        <div className="grid grid-cols-1 gap-3 py-5 text-sm sm:grid-cols-2 border-b border-earth-100">
          <div className="rounded-xl border border-earth-100 bg-cream/50 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-earth-600">
              Date &amp; Time
            </p>
            <p className="mt-1 font-semibold text-earth-900">
              {formatDateTime(order.otp_verified_at || order.created_at)}
            </p>
          </div>

          <div className="rounded-xl border border-earth-100 bg-cream/50 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-earth-600">
              Stall / Mess
            </p>
            <p className="mt-1 font-semibold text-earth-900">{order.mess}</p>
          </div>

          <div className="rounded-xl border border-earth-100 bg-cream/50 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-earth-600">
              Buyer
            </p>
            <p className="mt-1 font-semibold text-earth-900">
              {order.buyer_name}
            </p>
            <p className="text-xs font-mono text-earth-600">{order.buyer_id}</p>
            <p className="text-xs text-earth-600">{order.buyer_phone}</p>
          </div>

          <div className="rounded-xl border border-earth-100 bg-cream/50 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-earth-600">
              Recipient
            </p>
            {order.is_self_gift ? (
              <p className="mt-1 font-semibold text-emerald-700">
                Self-Gift (Collect now at {order.mess})
              </p>
            ) : (
              <>
                <p className="mt-1 font-semibold text-earth-900">
                  {order.recipient_name}
                </p>
                <p className="text-xs text-earth-600">
                  Hostel: {order.recipient_hostel}
                </p>
                <p className="text-xs font-mono text-earth-600">
                  {order.recipient_id}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Items Ordered Table */}
        <div className="py-5 border-b border-earth-100">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-earth-600">
            Items Ordered
          </p>
          <div className="overflow-hidden rounded-xl border border-earth-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-earth-100/70 text-[10px] font-bold uppercase tracking-wider text-earth-700">
                <tr>
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-3 py-2.5 text-center">Qty</th>
                  <th className="px-3 py-2.5 text-right">Price</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-100">
                {order.items.map((item) => (
                  <tr key={item.product_id}>
                    <td className="px-4 py-3 font-medium text-earth-900">
                      {item.name}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-earth-700">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-earth-600">
                      {formatINR(item.price)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-earth-900">
                      {formatINR(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Total Summary */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-xs text-earth-600">
              Status:{" "}
              <span className="font-semibold text-earth-900">
                {order.status}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-earth-600">
              The amount will be deducted from SWD account.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-earth-600">
              Total
            </p>
            <p className="font-display text-3xl font-bold tabular-nums text-terracotta-700">
              {formatINR(order.subtotal)}
            </p>
          </div>
        </div>

        {/* Samruddhi SHG Attribution Footer */}
        <div className="rounded-xl border border-dashed border-earth-200 bg-cream/60 px-5 py-4 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-earth-600">
            Handcrafted with love by
          </p>
          <div className="mt-2 flex items-center justify-center">
            <img
              src="/logos/samruddhi-logo.png"
              alt="Samruddhi — SHG Women Group of Nirmaan BITS Goa Chapter"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-earth-600">
            Self-Help Group (SHG) women of{" "}
            <strong className="text-earth-800">Samruddhi</strong>, an initiative
            under <strong className="text-earth-800">Nirmaan</strong> BITS
            Pilani K.K. Birla Goa Chapter.
          </p>
        </div>

        {/* Bottom 3-Organization Caption */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-medium text-earth-600">
          <span>Nirmaan Goa Chapter (NGO)</span>
          <span>&bull;</span>
          <span>JOGW (Joy of Giving Week)</span>
          <span>&bull;</span>
          <span>Samruddhi SHG</span>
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
    </div>
  );
}
