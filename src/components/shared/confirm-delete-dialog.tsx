"use client";

import { WorkflowMascot } from "@/components/brand/workflow-mascot";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmDeleteDialogProps {
  kind?: "content" | "kol";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  isDeleting?: boolean;
  onConfirm: () => void;
}

export function ConfirmDeleteDialog({
  kind = "content",
  open,
  onOpenChange,
  title = "Hapus data ini?",
  description = "Tindakan ini tidak bisa dibatalkan. Baris akan dihapus permanen dari Google Sheet.",
  isDeleting,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!isDeleting) onOpenChange(next); }}>
      <AlertDialogContent className="workflow-modal workflow-delete-modal">
        <AlertDialogHeader className="workflow-modal-heading">
          <WorkflowMascot kind={kind} action="delete" />
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
          <Button
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {isDeleting ? "Menghapus..." : "Hapus"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
