"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { InvoicePreview } from "@/components/organisms/InvoicePreview";
import { EmptyState } from "@/components/molecules/EmptyState";
import { Button } from "@/components/atoms/Button";
import { useFinanceStore } from "@/lib/store";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const invoice = useFinanceStore((s) =>
    s.apInvoices.find((i) => i.id === params?.id)
  );

  return (
    <AppShell>
      {invoice ? (
        <InvoicePreview invoice={invoice} />
      ) : (
        <EmptyState
          title="Invoice not found"
          description="This invoice ID does not exist in your current local payables dataset."
          icon={<FileQuestion className="h-5 w-5" />}
          action={
            <Link href="/payables">
              <Button size="sm">Back to Payables</Button>
            </Link>
          }
        />
      )}
    </AppShell>
  );
}
