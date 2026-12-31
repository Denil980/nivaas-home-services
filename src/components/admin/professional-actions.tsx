"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";

export function ProfessionalActions({
  professionalId,
  currentStatus,
}: {
  professionalId: string;
  currentStatus: "pending_review" | "approved" | "rejected" | "suspended";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = React.useState(false);
  const [rejectOpen, setRejectOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");

  const act = async (action: "approve" | "reject" | "suspend" | "reinstate") => {
    setPending(true);
    try {
      const response = await fetch(`/api/admin/professionals/${professionalId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: reason.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast({
          title: "Action could not be completed",
          description: data.error ?? "Please try again.",
          tone: "error",
        });
        return;
      }

      toast({
        title:
          action === "approve"
            ? "Professional approved"
            : action === "reject"
              ? "Application rejected"
              : action === "suspend"
                ? "Account suspended"
                : "Account reinstated",
        description: data.message,
        tone: "success",
      });

      setRejectOpen(false);
      setReason("");
      router.refresh();
    } catch {
      toast({
        title: "Network error",
        description: "Please try again in a moment.",
        tone: "error",
      });
    } finally {
      setPending(false);
    }
  };

  if (currentStatus === "approved") {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          isLoading={pending}
          onClick={() => act("suspend")}
        >
          Suspend
        </Button>
      </div>
    );
  }

  if (currentStatus === "suspended") {
    return (
      <Button
        variant="secondary"
        size="sm"
        isLoading={pending}
        onClick={() => act("reinstate")}
      >
        Reinstate
      </Button>
    );
  }

  if (currentStatus === "rejected") {
    return (
      <Button
        variant="secondary"
        size="sm"
        isLoading={pending}
        onClick={() => act("approve")}
      >
        Approve
      </Button>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          isLoading={pending}
          onClick={() => act("approve")}
        >
          <Check className="size-4" aria-hidden="true" />
          Approve
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setRejectOpen(true)}
        >
          <X className="size-4" aria-hidden="true" />
          Reject
        </Button>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Reject application</DialogTitle>
            <DialogDescription>
              The professional is notified with your reason. They can update
              their documents and reapply.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field label="Reason for rejection" htmlFor="reject-reason">
              <Textarea
                id="reject-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="For example: the identity document could not be verified."
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setRejectOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={pending}
              loadingLabel="Rejecting"
              onClick={() => act("reject")}
            >
              Reject application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
