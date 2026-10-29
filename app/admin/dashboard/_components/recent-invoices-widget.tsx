import Link from "next/link";
import { InvoiceRecord } from "@/type/billing";
import { formatDate, formatPrice } from "@/util/formatter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Receipt, ArrowRight, ExternalLink } from "lucide-react";

interface RecentInvoicesWidgetProps {
  invoices: InvoiceRecord[];
}

export function RecentInvoicesWidget({ invoices }: RecentInvoicesWidgetProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return (
          <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            PAID
          </span>
        );
      case "ISSUED":
        return (
          <span className="inline-flex items-center rounded-md bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 border border-amber-500/20">
            ISSUED
          </span>
        );
      case "VOID":
        return (
          <span className="inline-flex items-center rounded-md bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive border border-destructive/20">
            VOID
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-md bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground border">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-semibold tracking-tight">Recent Clinic Invoices</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Latest billing transactions and settlement statuses across all clients.
          </p>
        </div>

        <Link
          href="/admin/invoices"
          className="inline-flex items-center text-xs font-medium text-primary hover:underline gap-1 self-start sm:self-auto"
        >
          <span>Open Full Invoices Hub</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto">
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-muted-foreground">
            No invoices recorded in the system yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground uppercase border-b bg-muted/20">
              <tr>
                <th className="py-2.5 px-3 font-medium">Invoice</th>
                <th className="py-2.5 px-3 font-medium">Client</th>
                <th className="py-2.5 px-3 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium">Total Amount</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {invoices.map((inv) => {
                const client = inv.client;
                const clientName = client
                  ? [client.first_name, client.middle_name, client.last_name]
                      .filter(Boolean)
                      .join(" ")
                  : "Client";
                const initials = client
                  ? `${client.first_name?.[0] || ""}${client.last_name?.[0] || ""}`.toUpperCase()
                  : "CL";

                const invFormatted = String(inv.invoice_number).padStart(5, "0");

                return (
                  <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-3 font-mono font-medium text-xs text-foreground">
                      INV-{invFormatted}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7 border">
                          <AvatarImage src={client?.image || ""} alt={clientName} />
                          <AvatarFallback className="text-[10px] font-semibold bg-primary/10 text-primary">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="text-xs font-semibold">{clientName}</div>
                          {client?.email && (
                            <div className="text-[11px] text-muted-foreground">
                              {client.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-xs text-muted-foreground">
                      {formatDate(inv.invoice_date)}
                    </td>

                    <td className="py-3 px-3 text-xs font-semibold text-foreground">
                      {formatPrice(Number(inv.total_amount) || 0)}
                    </td>

                    <td className="py-3 px-3">
                      {getStatusBadge(inv.invoice_status)}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <Link
                        href="/admin/invoices"
                        className="inline-flex items-center text-xs font-medium text-primary hover:underline gap-1"
                      >
                        <span>Ledger</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
