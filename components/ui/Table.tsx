import * as React from "react";

export function TableContainer({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={["overflow-x-auto rounded-3xl bg-paper shadow-panel", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export function Table({
  className = "",
  children,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <table
      className={["w-full text-left text-small text-ink", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </table>
  );
}

export function TableHead({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={[
        "border-b hairline-divider bg-soft/70 text-small font-bold text-ink-2",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableBody({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={["divide-y hairline-divider", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </tbody>
  );
}

export function TableRow({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={["hover:bg-soft/35 transition-colors", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </tr>
  );
}

export function TableHeaderCell({
  className = "",
  children,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={["px-4 py-3 font-bold", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </th>
  );
}

export function TableCell({
  className = "",
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={["px-4 py-3.5", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </td>
  );
}
