"use client";

import { useState } from "react";
import { Check, Pencil, Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { productOptionGroups as seedGroups } from "@/lib/data";
import type { ProductOptionGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

const types: ProductOptionGroup["type"][] = [
  "Size",
  "Material",
  "Finish",
  "Turnaround",
  "Orientation",
];

interface GroupForm {
  name: string;
  type: ProductOptionGroup["type"];
  appliesTo: string;
  required: boolean;
  values: string;
}

const blankForm: GroupForm = {
  name: "",
  type: "Size",
  appliesTo: "All products",
  required: true,
  values: "",
};

export default function ProductOptionsPage() {
  const [groups, setGroups] = useState<ProductOptionGroup[]>(seedGroups);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductOptionGroup | null>(null);
  const [form, setForm] = useState<GroupForm>(blankForm);
  const [notice, setNotice] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setForm(blankForm);
    setModalOpen(true);
  };

  const openEdit = (group: ProductOptionGroup) => {
    setEditing(group);
    setForm({
      name: group.name,
      type: group.type,
      appliesTo: group.appliesTo,
      required: group.required,
      values: group.values.join(", "),
    });
    setModalOpen(true);
  };

  const save = () => {
    const name = form.name.trim();
    if (!name) return;
    const values = form.values
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (editing) {
      setGroups((prev) =>
        prev.map((group) =>
          group.id === editing.id
            ? { ...group, name, type: form.type, appliesTo: form.appliesTo, required: form.required, values }
            : group
        )
      );
      setNotice(`${name} updated`);
    } else {
      setGroups((prev) => [
        ...prev,
        {
          id: `OG-${Date.now()}`,
          name,
          type: form.type,
          appliesTo: form.appliesTo,
          required: form.required,
          values,
        },
      ]);
      setNotice(`${name} added`);
    }
    setModalOpen(false);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const toggleRequired = (id: string) => {
    setGroups((prev) =>
      prev.map((group) =>
        group.id === id ? { ...group, required: !group.required } : group
      )
    );
  };

  const remove = (group: ProductOptionGroup) => {
    setGroups((prev) => prev.filter((item) => item.id !== group.id));
    setNotice(`${group.name} removed`);
    window.setTimeout(() => setNotice(null), 2500);
  };

  const totalValues = groups.reduce((sum, group) => sum + group.values.length, 0);
  const requiredCount = groups.filter((group) => group.required).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Product options"
        description="Define the size, material, finish and turnaround choices customers see in the configurator."
        action={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" /> Add option group
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Option groups" value={String(groups.length)} icon={SlidersHorizontal} tone="brand" />
        <StatCard label="Required groups" value={String(requiredCount)} icon={Check} tone="emerald" />
        <StatCard label="Total values" value={String(totalValues)} icon={SlidersHorizontal} tone="violet" />
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <article
            key={group.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">{group.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">Applies to {group.appliesTo}</p>
              </div>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700 ring-1 ring-inset ring-brand-200">
                {group.type}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {group.values.map((value) => (
                <span
                  key={value}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600"
                >
                  {value}
                </span>
              ))}
              {group.values.length === 0 ? (
                <span className="text-[11px] italic text-slate-400">No values yet</span>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => toggleRequired(group.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset transition",
                  group.required
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-slate-100 text-slate-500 ring-slate-200"
                )}
              >
                {group.required ? "Required" : "Optional"}
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(group)}
                  className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Edit group"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(group)}
                  className="grid h-7 w-7 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                  aria-label="Delete group"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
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
                {editing ? "Edit option group" : "New option group"}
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
              <Field label="Group name" htmlFor="option-name">
                <Input
                  id="option-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Paper stock"
                />
              </Field>
              <Field label="Type" htmlFor="option-type">
                <Select
                  id="option-type"
                  value={form.type}
                  onChange={(event) =>
                    setForm({ ...form, type: event.target.value as ProductOptionGroup["type"] })
                  }
                >
                  {types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Applies to" htmlFor="option-applies">
                <Input
                  id="option-applies"
                  value={form.appliesTo}
                  onChange={(event) => setForm({ ...form, appliesTo: event.target.value })}
                  placeholder="All products"
                />
              </Field>
              <Field label="Required" htmlFor="option-required">
                <label className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm text-slate-700">
                  <input
                    id="option-required"
                    type="checkbox"
                    checked={form.required}
                    onChange={(event) => setForm({ ...form, required: event.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Customers must choose a value
                </label>
              </Field>
              <Field
                label="Values"
                htmlFor="option-values"
                hint="Separate each value with a comma."
                className="sm:col-span-2"
              >
                <Input
                  id="option-values"
                  value={form.values}
                  onChange={(event) => setForm({ ...form, values: event.target.value })}
                  placeholder="Matte, Gloss, Spot UV"
                />
              </Field>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={!form.name.trim()}>
                {editing ? "Save changes" : "Add group"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
