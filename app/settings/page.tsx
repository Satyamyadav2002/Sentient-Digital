"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, Save, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/templates/AppShell";
import { PageHeader } from "@/components/templates/PageHeader";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { Toggle } from "@/components/atoms/Toggle";
import { Button } from "@/components/atoms/Button";
import { Modal } from "@/components/atoms/Modal";
import { Divider } from "@/components/atoms/Divider";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { useFinanceStore } from "@/lib/store";
import { formatINR } from "@/lib/format";

export default function SettingsPage() {
  const settings = useFinanceStore((s) => s.settings);
  const updateSettings = useFinanceStore((s) => s.updateSettings);
  const resetDemoData = useFinanceStore((s) => s.resetDemoData);

  const [companyName, setCompanyName] = useState(settings.companyName);
  const [gstin, setGstin] = useState(settings.gstin);
  const [autoThreshold, setAutoThreshold] = useState(
    String(settings.autoApproveThreshold)
  );
  const [managerThreshold, setManagerThreshold] = useState(
    String(settings.managerThreshold)
  );
  const [autoSmall, setAutoSmall] = useState(settings.autoApproveSmallInvoices);
  const [tone, setTone] = useState(settings.reminderTone);
  const [cashThreshold, setCashThreshold] = useState(
    String(settings.cashAlertThreshold)
  );
  const [delegateApprovals, setDelegateApprovals] = useState(
    settings.delegateApprovals
  );
  const [delegateTo, setDelegateTo] = useState(settings.delegateTo);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setCompanyName(settings.companyName);
    setGstin(settings.gstin);
    setAutoThreshold(String(settings.autoApproveThreshold));
    setManagerThreshold(String(settings.managerThreshold));
    setAutoSmall(settings.autoApproveSmallInvoices);
    setTone(settings.reminderTone);
    setCashThreshold(String(settings.cashAlertThreshold));
    setDelegateApprovals(settings.delegateApprovals);
    setDelegateTo(settings.delegateTo);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const autoNum = Math.max(0, Number(autoThreshold) || 10000);
    const mgrNum = Math.max(autoNum + 1000, Number(managerThreshold) || 100000);
    updateSettings({
      companyName: companyName.trim() || "Sentient Digital Pvt. Ltd.",
      gstin: gstin.trim().toUpperCase(),
      autoApproveThreshold: autoNum,
      managerThreshold: mgrNum,
      autoApproveSmallInvoices: autoSmall,
      reminderTone: tone,
      cashAlertThreshold: Math.max(0, Number(cashThreshold) || 6500000),
      delegateApprovals,
      delegateTo,
    });
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Workspace Settings"
        title="Policies, rules &"
        italicAccent="demo controls."
        description="Changes save immediately to localStorage and re-evaluate pending invoice & expense approval levels."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-card border border-hairline bg-surface p-6 shadow-card lg:col-span-8"
        >
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-ink">Company Profile</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Company Name (shown in header)"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Sentient Digital Pvt. Ltd."
              />
              <Input
                label="Company GSTIN"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="29AABCS1429B1Z5"
              />
            </div>
          </div>

          <Divider />

          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Approval Thresholds (INR)
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Current rule: ≤{formatINR(Number(autoThreshold) || 0)} Auto · ≤
                {formatINR(Number(managerThreshold) || 0)} Manager · above goes to
                Finance Head.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Auto-approve limit (₹)"
                type="number"
                min={0}
                value={autoThreshold}
                onChange={(e) => setAutoThreshold(e.target.value)}
              />
              <Input
                label="Manager approval limit (₹)"
                type="number"
                min={1000}
                value={managerThreshold}
                onChange={(e) => setManagerThreshold(e.target.value)}
              />
            </div>
            <Toggle
              checked={autoSmall}
              onChange={setAutoSmall}
              label="Auto-approve small compliant invoices"
              description="Invoices below the auto-approve threshold with clean GST & duplicate checks bypass manual review."
            />
          </div>

          <Divider />

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-ink">
              Collections &amp; Alerts
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Default reminder tone"
                value={tone}
                onChange={(e) =>
                  setTone(e.target.value as "polite" | "firm" | "friendly")
                }
                options={[
                  { value: "polite", label: "Polite & professional" },
                  { value: "friendly", label: "Friendly nudge" },
                  { value: "firm", label: "Firm escalation" },
                ]}
              />
              <Input
                label="Cash forecast alert threshold (₹)"
                type="number"
                min={0}
                step={100000}
                value={cashThreshold}
                onChange={(e) => setCashThreshold(e.target.value)}
                hint="Fires alert if 13-week closing cash drops below this amount."
              />
            </div>
          </div>

          <Divider />

          <div className="space-y-4">
            <Toggle
              checked={delegateApprovals}
              onChange={(next) => {
                setDelegateApprovals(next);
                updateSettings({ delegateApprovals: next, delegateTo });
              }}
              label="Out of office / delegate approvals"
              description="Persists immediately and shows a live delegation banner in the unified /approvals inbox."
            />
            {delegateApprovals && (
              <div className="max-w-xs">
                <Select
                  label="Delegate approvals to"
                  value={delegateTo}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDelegateTo(next);
                    updateSettings({ delegateApprovals, delegateTo: next });
                  }}
                  options={[
                    { value: "Priya Nair (Controller)", label: "Priya Nair (Controller)" },
                    { value: "Meera Krishnan (VP Ops)", label: "Meera Krishnan (VP Ops)" },
                    { value: "Vikram Joshi (Finance Lead)", label: "Vikram Joshi (Finance Lead)" },
                  ]}
                />
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" leftIcon={<Save className="h-4 w-4" />}>
              Save changes
            </Button>
          </div>
        </form>

        <div className="space-y-5 lg:col-span-4">
          <SpotlightCard className="rounded-card border border-hairline editorial-surface p-6 space-y-3">
            <div className="flex items-center gap-2 text-accent">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-semibold text-ink">Local Persistence</h2>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              All invoices, approvals, matches, expenses, and settings are persisted in
              your browser under <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-ink">sd-finance-demo-v1</code>.
              Zero external APIs or credentials are used.
            </p>
          </SpotlightCard>

          <SpotlightCard className="rounded-card border border-danger-border bg-danger-soft/35 p-6 shadow-card space-y-3">
            <h2 className="text-base font-semibold text-danger-dark">
              Reset Demo Data
            </h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Restore the original seed dataset for Sentient Digital Pvt. Ltd. (FY 2026-27). Any edits you made will be cleared.
            </p>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setResetOpen(true)}
            >
              Reset demo data
            </Button>
          </SpotlightCard>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Restore seed dataset?"
        description="This resets all AP/AR invoices, bank reconciliation matches, expense claims, and settings back to defaults."
        maxWidth="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemoData();
                setResetOpen(false);
              }}
            >
              Confirm reset
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          You can always recreate new invoices and run simulations again after resetting.
        </p>
      </Modal>
    </AppShell>
  );
}
