'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Save,
  Loader2,
  Sparkles,
  Layers,
  Globe,
  Lock,
  Eye,
  Package,
  ExternalLink,
  Check,
  Search,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  DataTable,
  EmptyState,
  FormField,
  Modal,
  StatCard,
  Toggle,
  adminButton,
  adminInput,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { cn } from '@/lib/utils';
import type { DbCollection } from '@/lib/db/queries';
import type { CatalogProduct } from '@/lib/products';

const GRADIENTS = [
  { key: 'purple', label: 'Purple Luxe', val: 'from-purple-600/85 to-purple-900/40' },
  { key: 'rose', label: 'Rose Coral', val: 'from-rose-500/85 to-rose-900/40' },
  { key: 'indigo', label: 'Indigo Night', val: 'from-indigo-600/85 to-indigo-900/40' },
  { key: 'emerald', label: 'Mint Emerald', val: 'from-emerald-600/85 to-emerald-900/40' },
  { key: 'amber', label: 'Warm Amber', val: 'from-amber-600/85 to-amber-900/40' },
  { key: 'sky', label: 'Ocean Sky', val: 'from-sky-600/85 to-sky-900/40' },
  { key: 'dark', label: 'Obsidian Slate', val: 'from-slate-800/90 to-purple-950/70' },
];

const PRESET_COVERS = [
  { label: 'Fashion & Style', url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Sale & Deals', url: 'https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Sneakers & Street', url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Audio & Tech', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Luxury Bags', url: 'https://images.unsplash.com/photo-1584917033904-47e130721951?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Home & Living', url: 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Minimalist Desk', url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&q=80&w=1200' },
  { label: 'Wardrobe Essentials', url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&q=80&w=1200' },
];

export default function AdminCollectionsPage() {
  const at = useAdminTranslation();
  const [collections, setCollections] = useState<DbCollection[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingColl, setEditingColl] = useState<Partial<DbCollection> | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [prodSearch, setProdSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, pRes] = await Promise.all([
        fetch('/api/collections?view=all'),
        fetch('/api/products'),
      ]);

      if (cRes.ok) {
        const cData = await cRes.json();
        if (cData.collections) setCollections(cData.collections);
      }

      if (pRes.ok) {
        const pData = await pRes.json();
        if (pData.products) setProducts(pData.products);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const globalCount = collections.filter((c) => c.isGlobal).length;
  const communityCount = collections.filter((c) => !c.isGlobal).length;
  const publicCount = collections.filter((c) => c.isPublic).length;

  const handleEdit = async (c: DbCollection) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/collections/${c.slug}`);
      const data = await res.json();
      if (data.collection) {
        setEditingColl(data.collection);
        setSelectedProductIds(data.collection.productIds || []);
      } else {
        setEditingColl(c);
        setSelectedProductIds(c.productIds || []);
      }
    } catch {
      setEditingColl(c);
      setSelectedProductIds(c.productIds || []);
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingColl || !editingColl.name?.trim()) return;
    setBusy(true);
    setError(null);

    const payload = {
      ...editingColl,
      productIds: selectedProductIds,
    };

    try {
      let res: Response;
      if (editingColl.id) {
        res = await fetch(`/api/collections/${editingColl.slug}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/collections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save collection');
      }

      setNotice(editingColl.id ? 'Collection updated successfully.' : 'New collection created.');
      setEditingColl(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to save collection');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!confirm('Are you sure you want to delete this collection?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/collections/${slug}`, { method: 'DELETE' });
      if (res.ok) {
        setNotice('Collection deleted.');
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const filteredProducts = useMemo(() => {
    if (!prodSearch.trim()) return products;
    const q = prodSearch.toLowerCase();
    return products.filter((p) => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }, [products, prodSearch]);

  const toggleProductId = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const columns: Column<DbCollection>[] = [
    {
      key: 'name',
      header: 'Collection',
      render: (c) => (
        <div className="flex items-center gap-3">
          <div className="w-14 h-10 rounded-xl overflow-hidden relative shrink-0 border border-slate-100 bg-slate-900">
            <img src={c.cover} alt="" className="w-full h-full object-cover" />
            <div className={`absolute inset-0 bg-gradient-to-tr ${c.gradient} opacity-70`} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs text-slate-900">{c.name}</span>
              {c.isGlobal ? (
                <span className="bg-purple-100 text-purple-700 text-[9px] font-black uppercase px-1.5 py-0.2 rounded-sm">
                  {at("Official")}</span>
              ) : (
                <span className="bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.2 rounded-sm">
                  {at("User Edit")}</span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-medium truncate max-w-xs">{c.description}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'authorName',
      header: 'Creator',
      render: (c) => (
        <span className="text-xs font-semibold text-slate-700">{c.authorName}</span>
      ),
    },
    {
      key: 'itemCount',
      header: 'Items',
      render: (c) => (
        <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
          {c.itemCount || 0} {at("products")}</span>
      ),
    },
    {
      key: 'isPublic',
      header: 'Visibility',
      render: (c) => (
        <span
          className={cn(
            'inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full',
            c.isPublic
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          )}
        >
          {c.isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
          <span>{c.isPublic ? at("Public") : at("Private")}</span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link
            href={`/collections/${c.slug}`}
            target="_blank"
            title={at("View Live Page")}
            className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => handleEdit(c)}
            title={at("Edit Collection")}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(c.slug)}
            title={at("Delete Collection")}
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={at("Collections Manager")}
        subtitle={at("Create official store edits, manage customer-created community collections, and control public visibility.")}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingColl({
                name: '',
                slug: '',
                tagline: 'Official Edit',
                description: '',
                cover: PRESET_COVERS[0].url,
                gradient: GRADIENTS[0].val,
                isGlobal: true,
                isPublic: true,
                authorName: 'VegasTech Team',
              });
              setSelectedProductIds([]);
            }}
            className={adminButton.primary}
          >
            <Plus className="w-4 h-4" />
            {at("Create Global Collection")}</button>
        }
      />

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:text-emerald-900">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:text-rose-900">
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label={at("Total Collections")} value={String(collections.length)} icon={Layers} />
        <StatCard label={at("Official Curated")} value={String(globalCount)} icon={Sparkles} />
        <StatCard label={at("Community Edits")} value={String(communityCount)} icon={Globe} />
      </div>

      <AdminCard title={at("All Collections")} subtitle={at("Manage storefront collections and curated catalogs.")}>
        <DataTable<DbCollection>
          columns={columns}
          rows={collections}
          rowKey={(c) => c.id}
          searchable={(c) => `${c.name} ${c.authorName} ${c.description}`}
          empty={
            <EmptyState
              icon={Layers}
              title={at("No collections")}
              body={at("Create your first curated collection to organize products.")}
            />
          }
        />
      </AdminCard>

      {/* Edit / Create Modal */}
      {editingColl && (
        <Modal
          open={!!editingColl}
          onClose={() => setEditingColl(null)}
          title={editingColl.id ? at("Edit Collection") : at("Create Global Collection")}
          subtitle={at("Configure the collection name, description, visual gradient, and included products.")}
          width="max-w-3xl"
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={at("Collection Name *")}>
                <input
                  type="text"
                  required
                  value={editingColl.name || ''}
                  onChange={(e) => setEditingColl({ ...editingColl, name: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. Summer Essentials")}
                />
              </FormField>

              <FormField label={at("Tagline / Badge")}>
                <input
                  type="text"
                  value={editingColl.tagline || ''}
                  onChange={(e) => setEditingColl({ ...editingColl, tagline: e.target.value })}
                  className={adminInput}
                  placeholder={at("e.g. Just Landed / Trending")}
                />
              </FormField>
            </div>

            <FormField label={at("Description")}>
              <textarea
                rows={2}
                value={editingColl.description || ''}
                onChange={(e) => setEditingColl({ ...editingColl, description: e.target.value })}
                className={adminInput}
                placeholder={at("Detailed description of this collection...")}
              />
            </FormField>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={at("Gradient Theme")}>
                <select
                  value={editingColl.gradient || GRADIENTS[0].val}
                  onChange={(e) => setEditingColl({ ...editingColl, gradient: e.target.value })}
                  className={adminInput}
                >
                  {GRADIENTS.map((g) => (
                    <option key={g.key} value={g.val}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={at("Author Display Name")}>
                <input
                  type="text"
                  value={editingColl.authorName || ''}
                  onChange={(e) => setEditingColl({ ...editingColl, authorName: e.target.value })}
                  className={adminInput}
                  placeholder={at("VegasTech Team")}
                />
              </FormField>
            </div>

            {/* Cover Image & Presets */}
            <FormField label={at("Cover Image URL")}>
              <input
                type="url"
                value={editingColl.cover || ''}
                onChange={(e) => setEditingColl({ ...editingColl, cover: e.target.value })}
                className={adminInput}
                placeholder={at("https://images.unsplash.com/...")}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESET_COVERS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setEditingColl({ ...editingColl, cover: preset.url })}
                    className="text-[11px] font-bold text-purple-600 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded-lg transition-colors"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </FormField>

            {/* Products Selector */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  {at("Included Products (")}{selectedProductIds.length} {at("selected)")}</label>
                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder={at("Search products...")}
                    className="w-full ps-8 pe-2.5 py-1 text-[11px] rounded-lg border border-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1.5 bg-slate-50/50">
                {filteredProducts.map((p) => {
                  const selected = selectedProductIds.includes(p.id);
                  return (
                    <div
                      key={p.id}
                      onClick={() => toggleProductId(p.id)}
                      className={cn(
                        'flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors text-xs',
                        selected
                          ? 'bg-purple-100/70 text-purple-900 font-bold'
                          : 'bg-white text-slate-700 hover:bg-slate-100'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => { }}
                          className="rounded text-purple-600"
                        />
                        <img src={p.image} alt="" className="w-6 h-6 object-cover rounded-md" />
                        <span className="truncate max-w-sm">{p.title}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">${p.price}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Toggles */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div className="flex items-center gap-4">
                <Toggle
                  checked={editingColl.isGlobal ?? true}
                  onChange={(next) => setEditingColl({ ...editingColl, isGlobal: next })}
                  label={at("Official Curated Edit")}
                />
                <Toggle
                  checked={editingColl.isPublic ?? true}
                  onChange={(next) => setEditingColl({ ...editingColl, isPublic: next })}
                  label={at("Publicly Visible")}
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingColl(null)}
                  className={adminButton.secondary}
                >
                  {at("Cancel")}</button>
                <button type="submit" disabled={busy} className={adminButton.primary}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {at("Save Collection")}</button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
