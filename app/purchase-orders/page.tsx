"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, PackageCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Amount } from "@/components/atoms/Amount";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Modal } from "@/components/atoms/Modal";
import { FilterBar } from "@/components/molecules/FilterBar";
import { useFinanceStore } from "@/lib/store";
import { calculateGst, slugifyParty } from "@/lib/finance";
import { formatINR, formatShortDate } from "@/lib/format";
import { PoStatus, PurchaseOrder } from "@/lib/types";

const PO_STATUS_TONE: Record<PoStatus, "neutral" | "accent" | "amber" | "success" | "teal"> = {
  Draft: "neutral",
  Sent: "accent",
  "Partially Received": "amber",
  Received: "success",
  Closed: "teal",
};

export default function PurchaseOrdersPage() {
  const purchaseOrders = useFinanceStore((s) => s.purchaseOrders);
  const grns = useFinanceStore((s) => s.grns);
  const createPurchaseOrder = useFinanceStore((s) => s.createPurchaseOrder);
  const updatePoStatus = useFinanceStore((s) => s.updatePoStatus);
  const recordGrn = useFinanceStore((s) => s.recordGrn);
  const pushToast = useFinanceStore((s) => s.pushToast);

  const [statusFilter, setStatusFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [grnTarget, setGrnTarget] = useState<PurchaseOrder | null>(null);
  const [receivedBy, setReceivedBy] = useState("Warehouse Ops");
  const [grnNote, setGrnNote] = useState("");
  const [grnQtys, setGrnQtys] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    vendor: "",
    vendorEmail: "",
    gstin: "",
    expectedDate: "2027-01-10",
    gstRate: "18",
    notes: "",
    items: [{ description: "", qty: "1", rate: "" }],
  });

  const filtered = useMemo(
    () =>
      purchaseOrders.filter((p) =>
        statusFilter === "All" ? true : p.status === statusFilter
      ),
    [purchaseOrders, statusFilter]
  );

  const handleAddLine = () =>
    setForm((f) => ({
      ...f,
      items: [...f.items, { description: "", qty: "1", rate: "" }],
    }));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = form.items
      .filter((it) => it.description.trim() && Number(it.qty) > 0 && Number(it.rate) > 0)
      .map((it) => ({
        description: it.description.trim(),
        qty: Number(it.qty),
        rate: Number(it.rate),
      }));
    if (!form.vendor.trim() || validItems.length === 0) {
      pushToast({
        title: "Missing PO details",
        description: "Enter vendor name and at least one valid line item.",
        tone: "warning",
      });
      return;
    }
    createPurchaseOrder({
      vendor: form.vendor,
      vendorEmail: form.vendorEmail,
      gstin: form.gstin,
      expectedDate: form.expectedDate,
      gstRate: Number(form.gstRate) || 18,
      items: validItems,
      notes: form.notes,
    });
    setCreateOpen(false);
    setForm({
      vendor: "",
      vendorEmail: "",
      gstin: "",
      expectedDate: "2027-01-10",
      gstRate: "18",
      notes: "",
      items: [{ description: "", qty: "1", rate: "" }],
    });
  };

  const openGrnModal = (po: PurchaseOrder) => {
    const initial: Record<string, string> = {};
    for (const item of po.items) {
      const alreadyRec = grns
        .filter((g) => g.poId === po.id)
        .reduce(
          (sum, g) =>
            sum +
            g.items
              .filter((gi) => gi.poLineId === item.id)
              .reduce((ls, gi) => ls + gi.receivedQty, 0),
          0
        );
      initial[item.id] = String(Math.max(0, item.qty - alreadyRec));
    }
    setGrnQtys(initial);
    setReceivedBy("Warehouse Ops");
    setGrnNote("");
    setGrnTarget(po);
  };

  const handleRecordGrn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grnTarget) return;
    const lines = grnTarget.items
      .map((item) => ({
        poLineId: item.id,
        description: item.description,
        receivedQty: Math.max(0, Number(grnQtys[item.id]) || 0),
      }))
      .filter((l) => l.receivedQty > 0);
    if (lines.length === 0) {
      pushToast({
        title: "No received quantity entered",
        description: "Enter at least 1 unit received on any line item.",
        tone: "warning",
      });
      return;
    }
    recordGrn({
      poId: grnTarget.id,
      receivedBy,
      items: lines,
      note: grnNote,
    });
    setGrnTarget(null);
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Procurement & 3-Way Match"
        title="Purchase orders &"
        italicAccent="GRN ledger."
        description="Issue purchase orders, record real goods-received notes (GRN), and power authentic PO vs GRN vs Invoice 3-way matching on every bill."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Create PO
          </Button>
        }
      />

      <div className="space-y-5">
        <div className="rounded-card border border-hairline bg-surface p-4">
          <FilterBar
            value={statusFilter}
            onChange={setStatusFilter}
            options={["All", "Draft", "Sent", "Partially Received", "Received", "Closed"].map(
              (s) => ({
                value: s,
                label: s,
                count:
                  s === "All"
                    ? purchaseOrders.length
                    : purchaseOrders.filter((p) => p.status === s).length,
              })
            )}
          />
        </div>

        <div className="overflow-hidden rounded-card border border-hairline bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-3">PO Number / Vendor</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Expected</th>
                  <th className="px-4 py-3 text-right">PO Total (incl. GST)</th>
                  <th className="px-4 py-3">GRNs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/80">
                {filtered.map((po) => {
                  const subtotal = po.items.reduce((s, i) => s + i.qty * i.rate, 0);
                  const total = calculateGst(subtotal, po.gstRate).totalAmount;
                  const poGrns = grns.filter((g) => g.poId === po.id);
                  return (
                    <tr key={po.id} className="hover:bg-surface-hover transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink tabular-nums">{po.poNumber}</p>
                        <Link
                          href={`/vendors/${slugifyParty(po.vendor)}`}
                          className="text-xs text-accent hover:underline"
                        >
                          {po.vendor}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {po.items.map((it) => (
                          <div key={it.id} className="truncate max-w-[230px]">
                            {it.qty}× {it.description}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-muted whitespace-nowrap">
                        {formatShortDate(po.expectedDate)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Amount value={total} className="font-semibold text-ink" />
                        <p className="text-[11px] text-subtle">GST {po.gstRate}%</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums">
                        {poGrns.length === 0 ? (
                          <span className="text-subtle">None yet</span>
                        ) : (
                          poGrns.map((g) => (
                            <div key={g.id} className="font-medium text-success-dark">
                              {g.grnNumber}
                            </div>
                          ))
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={PO_STATUS_TONE[po.status]} dot>
                          {po.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {po.status !== "Closed" && po.status !== "Received" && (
                            <Button
                              size="sm"
                              variant="success"
                              leftIcon={<PackageCheck className="h-3.5 w-3.5" />}
                              onClick={() => openGrnModal(po)}
                            >
                              Record GRN
                            </Button>
                          )}
                          {po.status === "Received" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => updatePoStatus(po.id, "Closed")}
                            >
                              Close PO
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recorded GRNs table */}
        <section className="overflow-hidden rounded-card border border-hairline bg-surface">
          <div className="border-b border-hairline bg-canvas px-5 py-3">
            <h2 className="text-sm font-semibold text-ink">
              Goods Received Notes ({grns.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-muted uppercase tracking-wider text-[10px]">
                  <th className="px-5 py-2.5">GRN #</th>
                  <th className="px-4 py-2.5">Linked PO</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Received By</th>
                  <th className="px-4 py-2.5">Items Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/70">
                {grns.map((g) => (
                  <tr key={g.id}>
                    <td className="px-5 py-3 font-semibold text-ink tabular-nums">{g.grnNumber}</td>
                    <td className="px-4 py-3 font-medium text-accent tabular-nums">{g.poNumber}</td>
                    <td className="px-4 py-3 text-muted tabular-nums">{formatShortDate(g.date)}</td>
                    <td className="px-4 py-3 text-ink-secondary">{g.receivedBy}</td>
                    <td className="px-4 py-3 text-muted">
                      {g.items.map((it) => `${it.receivedQty}× ${it.description}`).join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Create PO Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create purchase order"
        description="Sequential PO number (PO-26-xxx) assigned automatically."
        maxWidth="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-po-form">
              Issue PO
            </Button>
          </>
        }
      >
        <form id="create-po-form" onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Vendor name"
              required
              value={form.vendor}
              onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              placeholder="e.g. Shree Steel & Alloys"
            />
            <Input
              label="Vendor email (optional)"
              type="email"
              value={form.vendorEmail}
              onChange={(e) => setForm({ ...form, vendorEmail: e.target.value })}
            />
            <Input
              label="GSTIN (optional)"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="GST %"
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                options={[
                  { value: "0", label: "0%" },
                  { value: "5", label: "5%" },
                  { value: "12", label: "12%" },
                  { value: "18", label: "18%" },
                  { value: "28", label: "28%" },
                ]}
              />
              <Input
                label="Expected date"
                type="date"
                value={form.expectedDate}
                onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink">Line items</p>
              <Button size="sm" variant="ghost" onClick={handleAddLine} leftIcon={<Plus className="h-3 w-3" />}>
                Add line
              </Button>
            </div>
            {form.items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-6">
                  <Input
                    placeholder="Item / service description"
                    value={it.description}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setForm({ ...form, items: next });
                    }}
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    type="number"
                    min={1}
                    placeholder="Qty"
                    value={it.qty}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx] = { ...next[idx], qty: e.target.value };
                      setForm({ ...form, items: next });
                    }}
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min={1}
                    placeholder="Rate ₹"
                    value={it.rate}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx] = { ...next[idx], rate: e.target.value };
                      setForm({ ...form, items: next });
                    }}
                  />
                </div>
                <div className="col-span-1 flex justify-end pb-1">
                  {form.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          items: form.items.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove line"
                      className="rounded p-1.5 text-subtle hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="text-right text-xs text-muted tabular-nums">
            Estimated total:{" "}
            <strong className="text-ink">
              {formatINR(
                calculateGst(
                  form.items.reduce(
                    (s, it) => s + (Number(it.qty) || 0) * (Number(it.rate) || 0),
                    0
                  ),
                  Number(form.gstRate) || 18
                ).totalAmount
              )}
            </strong>
          </p>
        </form>
      </Modal>

      {/* Record GRN Modal */}
      <Modal
        open={Boolean(grnTarget)}
        onClose={() => setGrnTarget(null)}
        title={grnTarget ? `Record GRN — ${grnTarget.poNumber}` : "Record GRN"}
        description={grnTarget ? `Confirm received quantities for ${grnTarget.vendor}.` : undefined}
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setGrnTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="record-grn-form" variant="success">
              Create GRN
            </Button>
          </>
        }
      >
        {grnTarget && (
          <form id="record-grn-form" onSubmit={handleRecordGrn} className="space-y-4">
            <Input
              label="Received by"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
            />
            <div className="space-y-2.5">
              {grnTarget.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-canvas p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{item.description}</p>
                    <p className="text-[11px] text-muted tabular-nums">
                      PO Qty: {item.qty} · Rate: {formatINR(item.rate)}
                    </p>
                  </div>
                  <div className="w-24 shrink-0">
                    <Input
                      type="number"
                      min={0}
                      max={item.qty * 2}
                      value={grnQtys[item.id] ?? "0"}
                      onChange={(e) =>
                        setGrnQtys({ ...grnQtys, [item.id]: e.target.value })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
            <Input
              label="Inspection note (optional)"
              value={grnNote}
              onChange={(e) => setGrnNote(e.target.value)}
              placeholder="e.g. Verified serial numbers / service delivery sign-off"
            />
          </form>
        )}
      </Modal>
    </AppShell>
  );
}
