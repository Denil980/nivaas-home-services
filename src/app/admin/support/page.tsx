import type { Metadata } from "next";
import { Headphones } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminTickets } from "@/server/admin-repo";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Support",
};

const statusTone: Record<string, "neutral" | "brand" | "success" | "danger"> = {
  open: "neutral",
  in_progress: "brand",
  waiting_on_customer: "warning" as never,
  resolved: "success",
  closed: "neutral",
};

const priorityTone: Record<string, "neutral" | "brand" | "danger"> = {
  low: "neutral",
  normal: "neutral",
  high: "brand",
  urgent: "danger",
};

export default async function AdminSupportPage() {
  const tickets = await getAdminTickets();
  const open = tickets.filter((t) => t.status === "open" || t.status === "in_progress");

  return (
    <div className="space-y-4">
      <p className="text-[0.875rem] text-ink-500">
        {open.length} of {tickets.length} tickets need a response. Tickets are
        raised from the customer dashboard.
      </p>

      {tickets.length ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-left">
              <thead>
                <tr className="border-b border-line bg-canvas-2">
                  <Th>Reference</Th>
                  <Th>Subject</Th>
                  <Th>Customer</Th>
                  <Th>Priority</Th>
                  <Th>Status</Th>
                  <Th align="right">Messages</Th>
                  <Th align="right">Raised</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="transition-colors duration-150 hover:bg-canvas-2/60"
                  >
                    <Td>
                      <span className="font-mono text-[0.8125rem] font-semibold text-ink-900">
                        {ticket.reference}
                      </span>
                    </Td>
                    <Td>
                      <p className="text-[0.875rem] font-medium text-ink-900">
                        {ticket.subject}
                      </p>
                      <p className="text-[0.75rem] capitalize text-ink-400">
                        {ticket.category.replace(/_/g, " ")}
                      </p>
                    </Td>
                    <Td>
                      <span className="text-[0.875rem] text-ink-700">
                        {ticket.customerName ?? "—"}
                      </span>
                    </Td>
                    <Td>
                      <Badge variant={priorityTone[ticket.priority] ?? "neutral"} size="sm">
                        {ticket.priority}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge variant={statusTone[ticket.status] ?? "neutral"} size="sm">
                        {ticket.status.replace(/_/g, " ")}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.875rem] text-ink-700 tabular">
                        {ticket.messageCount}
                      </span>
                    </Td>
                    <Td align="right">
                      <span className="text-[0.8125rem] text-ink-500">
                        {formatDateTime(ticket.createdAt)}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white">
          <EmptyState
            icon={<Headphones className="size-5" strokeWidth={1.7} />}
            title="No support tickets raised"
            description="Customer questions and disputes appear here so they can be tracked to resolution."
          />
        </div>
      )}
    </div>
  );
}

function Th({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <td
      className={cn(
        "px-5 py-3 align-middle",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {children}
    </td>
  );
}

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}
