"use client";

import { useState } from "react";
import { BadgePercent, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { pricingRules as seedRules } from "@/lib/data";
import type { PricingRule } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

const types: PricingRule["type"][] = [
  "Volume Discount",
  "Surcharge",
  "Fixed Price",
  "Promo",
];

interface RuleForm {
  name: string;
  scope: string;
  type: PricingRule["type"];
  value: string;
  minQty: string;
  description: string;
}

const blankForm: RuleForm = {
  name: "",
  scope: "All products",
  type: "Volume Discount",
  value: "",
  minQty: "100",
  description: "",
};

export default function PricingRulesPage() {
  const [rules, setRules] = useState<PricingRule[]>(seedRules);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PricingRule | null>(null);
  const [form, setForm] = useState<RuleForm>(blankForm);
  const [notice, setNotice] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setForm(blankForm);
    setModalOpen(true);
  };

  const openEdit = (rule: PricingRule) => {
    setEditing(rule);
    setForm({
      name: rule.name,
      scope: rule.scope,
      type: rule.type,
      value: rule.value,
      minQty: String(rule.minQty),
      description: rule.description,
    });
    setModalOpen(true);
  };

  const save = () => {
    const name = form.name.trim();
    if (!name) return;
    if (editing) {
      setRules((prev) =>
        prev.map((rule) =>
          rule.id === editing.id
            ? {
                ...rule,
                name,
                scope: form.scope,
                type: form.type,
                value: form.value,
                minQty: Number(form.minQty) || 1,
                description: form.description,
              }
            : rule
        )
      );
      setNotice(`${name} updated`);
    } else {
      setRules((prev) => [
        ...prev,
        {
          id: `PR-${Date.now()}`,
          name,
          scope: form.scope,
          type: form.type,
          value: form.value,
          minQty: Number(form.minQty) || 1,
          active: true,
          description: form.description,
        },
      ]);
      setNotice(`${name} created`);
    }
    setModalOpen(false);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const toggleActive = (id: string) => {
    setRules((prev) =>
      prev.map((rule) => (rule.id === id ? { ...rule, active: !rule.active } : rule))
    );
  };

  const remove = (rule: PricingRule) => {
    setRules((prev) => prev.filter((item) => item.id !== rule.id));
    setNotice(`${rule.name} deleted`);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const activeRules = rules.filter((rule) => rule.active);
  const volumeTiers = rules
    .filter((rule) => rule.type === "Volume Discount")
    .sort((a, b) => a.minQty - b.minQty);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Pricing rules"
        description="Control volume discounts, rush surcharges, fixed prices and seasonal promos."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> New rule
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total rules" value={String(rules.length)} icon={BadgePercent} tone="brand" />
        <StatCard label="Active rules" value={String(activeRules.length)} icon={Check} tone="emerald" />
        <StatCard
          label="Highest tier"
          value={volumeTiers.length ? `${formatNumber(volumeTiers[volumeTiers.length - 1].minQty)}+` : "—"}
          icon={BadgePercent}
          tone="violet"
          caption="units for best rate"
        />
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">Volume discount ladder</h2>
        <p className="text-xs text-slate-500">Automatically applied at checkout based on quantity.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {volumeTiers.map((tier, index) => (
            <div
              key={tier.id}
              className={cn(
                "rounded-xl p-4 ring-1 ring-inset",
                index === volumeTiers.length - 1
                  ? "bg-brand-600 text-white ring-brand-600"
                  : "bg-slate-50 text-slate-800 ring-slate-200"
              )}
            >
              <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">
                Tier {index + 1}
              </p>
              <p className="mt-1 text-lg font-black">{tier.value}</p>
              <p className="text-xs opacity-80">{formatNumber(tier.minQty)}+ units</p>
            </div>
          ))}
        </div>
      </section>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">Rule</th>
                <th className="px-5 py-3 font-semibold">Scope</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Value</th>
                <th className="px-5 py-3 font-semibold">Min qty</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((rule) => (
                <tr key={rule.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-slate-900">{rule.name}</p>
                    <p className="max-w-[260px] truncate text-xs text-slate-400">
                      {rule.description}
                    </p>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{rule.scope}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {rule.type}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-bold text-slate-900">
                    {rule.value}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatNumber(rule.minQty)}</td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(rule.id)}
                      role="switch"
                      aria-checked={rule.active}
                      className={cn(
                        "relative h-6 w-11 rounded-full transition-colors",
                        rule.active ? "bg-brand-600" : "bg-slate-300"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                          rule.active && "translate-x-5"
                        )}
                      />
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(rule)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                        aria-label="Edit rule"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(rule)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                        aria-label="Delete rule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
            aria-hidden
          />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Edit pricing rule" : "New pricing rule"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Rule name" htmlFor="rule-name" className="sm:col-span-2">
                <Input
                  id="rule-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Volume — 2,000+"
                />
              </Field>
              <Field label="Scope" htmlFor="rule-scope">
                <Input
                  id="rule-scope"
                  value={form.scope}
                  onChange={(event) => setForm({ ...form, scope: event.target.value })}
                  placeholder="All products"
                />
              </Field>
              <Field label="Type" htmlFor="rule-type">
                <Select
                  id="rule-type"
                  value={form.type}
                  onChange={(event) =>
                    setForm({ ...form, type: event.target.value as PricingRule["type"] })
                  }
                >
                  {types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Value" htmlFor="rule-value">
                <Input
                  id="rule-value"
                  value={form.value}
                  onChange={(event) => setForm({ ...form, value: event.target.value })}
                  placeholder="e.g. 12% off"
                />
              </Field>
              <Field label="Minimum quantity" htmlFor="rule-min">
                <Input
                  id="rule-min"
                  type="number"
                  min="1"
                  value={form.minQty}
                  onChange={(event) => setForm({ ...form, minQty: event.target.value })}
                />
              </Field>
              <Field label="Description" htmlFor="rule-description" className="sm:col-span-2">
                <Textarea
                  id="rule-description"
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Explain when this rule applies."
                />
              </Field>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={!form.name.trim()}>
                {editing ? "Save changes" : "Create rule"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
