"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/Toast";

export function UiKitFeedback() {
  const toast = useToast();
  const confirm = useConfirm();

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => toast.success("Product saved", "Changes are live on the store.")}>
        Success toast
      </Button>
      <Button variant="secondary" onClick={() => toast.error("Could not save", "The server did not respond. Try again.")}>
        Error toast
      </Button>
      <Button variant="secondary" onClick={() => toast.info("Export started", "You'll get a download link shortly.")}>
        Info toast
      </Button>
      <Button
        variant="secondary"
        onClick={async () => {
          const ok = await confirm({
            title: "Publish homepage changes?",
            description: "Visitors will see the new banners immediately.",
            confirmLabel: "Publish",
          });
          toast.info(ok ? "Confirmed" : "Cancelled");
        }}
      >
        Confirm dialog
      </Button>
      <Button
        variant="danger"
        icon={Trash2}
        onClick={async () => {
          const ok = await confirm({
            title: "Delete this category?",
            description: "Products in it will become uncategorised. This can't be undone.",
            confirmLabel: "Delete",
            danger: true,
          });
          toast.info(ok ? "Deleted (demo)" : "Cancelled");
        }}
      >
        Danger confirm
      </Button>
    </div>
  );
}
