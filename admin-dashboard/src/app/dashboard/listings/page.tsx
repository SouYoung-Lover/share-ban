'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import {
  Package,
  Loader2,
  Search,
  Plus,
  Pencil,
  Trash2,
  Upload,
  ImageIcon,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  X,
  Check,
} from 'lucide-react';

/* types */

interface Category {
  id: string;
  category: string;
  display_name: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

interface Product {
  id: string;
  name: string;
  platform: string;
  category: string;
  image_url: string | null;
  description: string | null;
  is_active: boolean;
}

/* page */

export default function CatalogPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // category form
  const [catModal, setCatModal] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [catForm, setCatForm] = useState({ category: '', display_name: '', icon: 'apps', sort_order: 0 });
  const [savingCat, setSavingCat] = useState(false);

  // product form
  const [prodModal, setProdModal] = useState(false);
  const [editProd, setEditProd] = useState<Product | null>(null);
  const [prodForm, setProdForm] = useState({ name: '', platform: '', category: '', description: '' });
  const [prodImageFile, setProdImageFile] = useState<File | null>(null);
  const [prodImagePreview, setProdImagePreview] = useState<string | null>(null);
  const [savingProd, setSavingProd] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [actionId, setActionId] = useState<string | null>(null);
  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /* fetch */

  const fetchAll = async () => {
    setLoading(true);
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      const [catRes, prodRes] = await Promise.all([
        supabaseAdmin.from('discover_categories').select('*').order('sort_order', { ascending: true }),
        supabaseAdmin.from('products').select('*').order('name', { ascending: true }),
      ]);
      if (!catRes.error) {
        const seen = new Set<string>();
        setCategories((catRes.data || []).filter((c) => seen.has(c.id) ? false : (seen.add(c.id), true)));
      }
      if (!prodRes.error) {
        const seen = new Set<string>();
        setProducts((prodRes.data || []).filter((p) => seen.has(p.id) ? false : (seen.add(p.id), true)));
      }
    } finally {
      setLoading(false);
      clearTimeout(loadingTimeout.current);
    }
  };

  useEffect(() => { fetchAll(); }, []);
  useRefreshOnFocus(fetchAll);

  /* category CRUD */

  const openCatModal = (cat?: Category) => {
    if (cat) {
      setEditCat(cat);
      setCatForm({ category: cat.category, display_name: cat.display_name, icon: cat.icon, sort_order: cat.sort_order });
    } else {
      setEditCat(null);
      setCatForm({ category: '', display_name: '', icon: 'apps', sort_order: categories.length + 1 });
    }
    setCatModal(true);
  };

  const handleSaveCat = async () => {
    if (!catForm.category.trim() || !catForm.display_name.trim()) return;
    setSavingCat(true);
    try {
      const slug = catForm.category.toLowerCase().replace(/[^a-z0-9_]/g, '_');
      if (editCat) {
        const { error } = await supabaseAdmin
          .from('discover_categories')
          .update({ display_name: catForm.display_name, icon: catForm.icon, sort_order: catForm.sort_order })
          .eq('id', editCat.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseAdmin
          .from('discover_categories')
          .insert({ category: slug, display_name: catForm.display_name, icon: catForm.icon, sort_order: catForm.sort_order });
        if (error) throw error;
      }
      setCatModal(false);
      fetchAll();
    } catch (err: any) {
      alert(err.message || 'Failed to save category');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCat = async (cat: Category) => {
    const prodsInCat = products.filter((p) => p.category === cat.category);
    if (prodsInCat.length > 0) {
      alert(`Cannot delete "${cat.display_name}" -- it still has ${prodsInCat.length} product(s). Remove them first.`);
      return;
    }
    if (!confirm(`Delete category "${cat.display_name}"?`)) return;
    setActionId(cat.id);
    try {
      await supabaseAdmin.from('discover_categories').delete().eq('id', cat.id);
      fetchAll();
    } finally {
      setActionId(null);
    }
  };

  const handleToggleCat = async (cat: Category) => {
    setActionId(cat.id);
    try {
      await supabaseAdmin.from('discover_categories').update({ is_active: !cat.is_active }).eq('id', cat.id);
      setCategories((prev) => prev.map((c) => c.id === cat.id ? { ...c, is_active: !c.is_active } : c));
    } finally {
      setActionId(null);
    }
  };

  /* product CRUD */

  const openProdModal = (categorySlug: string, prod?: Product) => {
    if (prod) {
      setEditProd(prod);
      setProdForm({ name: prod.name, platform: prod.platform, category: prod.category, description: prod.description || '' });
      setProdImagePreview(prod.image_url);
    } else {
      setEditProd(null);
      setProdForm({ name: '', platform: '', category: categorySlug, description: '' });
      setProdImagePreview(null);
    }
    setProdImageFile(null);
    setProdModal(true);
  };

  const handleProdImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setProdImageFile(file);
    setProdImagePreview(URL.createObjectURL(file));
  };

  const handleSaveProd = async () => {
    if (!prodForm.name.trim() || !prodForm.platform.trim() || !prodForm.category.trim()) return;
    setSavingProd(true);
    try {
      let imageUrl = editProd?.image_url || null;

      if (prodImageFile) {
        const ext = prodImageFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const fileName = `${prodForm.category}/${prodForm.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now()}.${ext}`;
        const { error: upErr } = await supabaseAdmin.storage
          .from('product-images')
          .upload(fileName, prodImageFile, { contentType: prodImageFile.type, upsert: true });
        if (upErr) throw upErr;

        const { data: urlData } = supabaseAdmin.storage
          .from('product-images')
          .getPublicUrl(fileName);
        imageUrl = urlData.publicUrl;
      }

      if (editProd) {
        const { error } = await supabaseAdmin
          .from('products')
          .update({
            name: prodForm.name.trim(),
            platform: prodForm.platform.trim(),
            description: prodForm.description.trim() || null,
            image_url: imageUrl,
          })
          .eq('id', editProd.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseAdmin
          .from('products')
          .insert({
            name: prodForm.name.trim(),
            platform: prodForm.platform.trim(),
            category: prodForm.category,
            description: prodForm.description.trim() || null,
            image_url: imageUrl,
          });
        if (error) throw error;
      }
      setProdModal(false);
      fetchAll();
    } catch (err: any) {
      alert(err.message || 'Failed to save product');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProd = async (prod: Product) => {
    if (!confirm(`Delete product "${prod.name}"? This will permanently remove it and affect existing listings.`)) return;
    setActionId(prod.id);
    try {
      const { error } = await supabaseAdmin.from('products').delete().eq('id', prod.id);
      if (error) throw error;
      fetchAll();
    } catch (err: any) {
      alert(err.message || 'Failed to delete product');
    } finally {
      setActionId(null);
    }
  };

  const handleToggleProd = async (prod: Product) => {
    setActionId(prod.id);
    try {
      await supabaseAdmin.from('products').update({ is_active: !prod.is_active }).eq('id', prod.id);
      setProducts((prev) => prev.map((p) => p.id === prod.id ? { ...p, is_active: !p.is_active } : p));
    } finally {
      setActionId(null);
    }
  };

  /* helpers */

  const filteredProducts = (catSlug: string) => {
    let prods = products.filter((p) => p.category === catSlug);
    if (search.trim()) {
      const q = search.toLowerCase();
      prods = prods.filter(
        (p) => p.name.toLowerCase().includes(q) || p.platform.toLowerCase().includes(q)
      );
    }
    return prods;
  };

  /* render */

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Package className="w-6 h-6 text-cyan-400" />
            Product Catalog
          </h1>
          <p className="text-sm text-[#666] mt-1">Manage categories &amp; products shown across the app</p>
        </div>
        <button
          onClick={() => openCatModal()}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 text-cyan-400 rounded-lg text-sm font-medium hover:bg-cyan-500/20 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Category
        </button>
      </div>

      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name or platform..."
          className="w-full pl-9 pr-3 py-2 bg-[#14161d] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
        />
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 text-[#555]">
          <FolderOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No categories yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => {
            const isExpanded = expandedCat === cat.id;
            const prods = filteredProducts(cat.category);

            return (
              <div key={cat.id} className="rounded-xl border border-[#262a32] overflow-hidden">
                {/* Category header row */}
                <div
                  className={`flex items-center gap-3 px-5 py-3.5 cursor-pointer transition-colors ${
                    isExpanded ? 'bg-[#14161d]' : 'bg-[#0c0d11] hover:bg-[#14161d]'
                  }`}
                  onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#666] flex-shrink-0" />
                  )}

                  <div className="flex-1 min-w-0">
                    <span className="text-white font-medium">{cat.display_name}</span>
                    <span className="ml-2 text-xs text-[#555]">({cat.category})</span>
                    <span className="ml-3 text-xs text-[#666]">{prods.length} product{prods.length !== 1 ? 's' : ''}</span>
                  </div>

                  {!cat.is_active && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-yellow-500/10 text-yellow-400">Hidden</span>
                  )}

                  {/* Category actions */}
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleToggleCat(cat)}
                      disabled={actionId === cat.id}
                      title={cat.is_active ? 'Hide category' : 'Show category'}
                      className="p-1.5 text-[#555] hover:text-cyan-400 transition-colors disabled:opacity-50"
                    >
                      {actionId === cat.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : cat.is_active ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => openCatModal(cat)}
                      title="Edit category"
                      className="p-1.5 text-[#555] hover:text-cyan-400 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCat(cat)}
                      disabled={actionId === cat.id}
                      title="Delete category"
                      className="p-1.5 text-[#555] hover:text-red-400 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded product list */}
                {isExpanded && (
                  <div className="border-t border-[#1a1c24]">
                    <button
                      onClick={() => openProdModal(cat.category)}
                      className="flex items-center gap-2 w-full px-5 py-3 text-sm text-cyan-400 hover:bg-[#14161d] transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Add product to {cat.display_name}
                    </button>

                    {prods.length === 0 ? (
                      <div className="px-5 py-8 text-center text-[#555] text-sm">
                        No products in this category yet.
                      </div>
                    ) : (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-[#0c0d11] border-t border-b border-[#1a1c24] text-left">
                            <th className="px-5 py-2.5 text-[10px] font-medium text-[#555] uppercase tracking-wide">Logo</th>
                            <th className="px-5 py-2.5 text-[10px] font-medium text-[#555] uppercase tracking-wide">Product</th>
                            <th className="px-5 py-2.5 text-[10px] font-medium text-[#555] uppercase tracking-wide">Platform</th>
                            <th className="px-5 py-2.5 text-[10px] font-medium text-[#555] uppercase tracking-wide">Status</th>
                            <th className="px-5 py-2.5 text-[10px] font-medium text-[#555] uppercase tracking-wide">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1a1c24]">
                          {prods.map((prod) => (
                            <tr key={prod.id} className="bg-[#0c0d11] hover:bg-[#14161d] transition-colors">
                              <td className="px-5 py-3">
                                {prod.image_url ? (
                                  <img
                                    src={prod.image_url}
                                    alt={prod.name}
                                    className="w-9 h-9 rounded-lg object-cover"
                                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-lg bg-[#1a1c24] flex items-center justify-center">
                                    <ImageIcon className="w-4 h-4 text-[#555]" />
                                  </div>
                                )}
                              </td>
                              <td className="px-5 py-3">
                                <p className="font-medium text-white">{prod.name}</p>
                                {prod.description && <p className="text-[11px] text-[#555] truncate max-w-[240px]">{prod.description}</p>}
                              </td>
                              <td className="px-5 py-3 text-[#888]">{prod.platform}</td>
                              <td className="px-5 py-3">
                                {prod.is_active ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-green-500/10 text-green-400">Active</span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-500/10 text-red-400">Inactive</span>
                                )}
                              </td>
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleToggleProd(prod)}
                                    disabled={actionId === prod.id}
                                    title={prod.is_active ? 'Deactivate' : 'Activate'}
                                    className="p-1.5 text-[#555] hover:text-cyan-400 transition-colors disabled:opacity-50"
                                  >
                                    {actionId === prod.id ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : prod.is_active ? (
                                      <Check className="w-4 h-4" />
                                    ) : (
                                      <X className="w-4 h-4" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => openProdModal(cat.category, prod)}
                                    title="Edit product"
                                    className="p-1.5 text-[#555] hover:text-cyan-400 transition-colors"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteProd(prod)}
                                    disabled={actionId === prod.id}
                                    title="Deactivate product"
                                    className="p-1.5 text-[#555] hover:text-red-400 transition-colors disabled:opacity-50"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Category Modal */}
      {catModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#14161d] border border-[#262a32] rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-white mb-5">
              {editCat ? 'Edit Category' : 'New Category'}
            </h2>

            <div className="space-y-4">
              {!editCat && (
                <div>
                  <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Slug</label>
                  <input
                    type="text"
                    value={catForm.category}
                    onChange={(e) => setCatForm({ ...catForm, category: e.target.value })}
                    placeholder="e.g. vpn, productivity"
                    className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Display Name</label>
                <input
                  type="text"
                  value={catForm.display_name}
                  onChange={(e) => setCatForm({ ...catForm, display_name: e.target.value })}
                  placeholder="e.g. VPN Services"
                  className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Icon (Ionicon name)</label>
                  <input
                    type="text"
                    value={catForm.icon}
                    onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                    placeholder="e.g. game-controller"
                    className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
                <div className="w-24">
                  <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Order</label>
                  <input
                    type="number"
                    value={catForm.sort_order}
                    onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setCatModal(false)}
                className="px-4 py-2 text-sm text-[#888] hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCat}
                disabled={savingCat}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-medium hover:bg-cyan-600 transition-colors disabled:opacity-50"
              >
                {savingCat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editCat ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {prodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#14161d] border border-[#262a32] rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-white mb-5">
              {editProd ? 'Edit Product' : 'New Product'}
            </h2>

            <div className="space-y-4">
              {/* Image upload */}
              <div>
                <label className="text-xs text-[#888] uppercase tracking-wide mb-2 block">Brand Logo</label>
                <div className="flex items-center gap-4">
                  {prodImagePreview ? (
                    <img src={prodImagePreview} alt="Preview" className="w-16 h-16 rounded-xl object-cover border border-[#262a32]" />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#0c0d11] border border-[#262a32] flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-[#555]" />
                    </div>
                  )}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-[#888] hover:text-white hover:border-cyan-500/50 transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    {prodImagePreview ? 'Change' : 'Upload'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProdImageSelect}
                    className="hidden"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Product Name</label>
                <input
                  type="text"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  placeholder="e.g. Netflix Premium"
                  className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              <div>
                <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Platform</label>
                <input
                  type="text"
                  value={prodForm.platform}
                  onChange={(e) => setProdForm({ ...prodForm, platform: e.target.value })}
                  placeholder="e.g. netflix, xbox"
                  className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              <div>
                <label className="text-xs text-[#888] uppercase tracking-wide mb-1 block">Description (optional)</label>
                <textarea
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  placeholder="Brief description..."
                  rows={2}
                  className="w-full px-3 py-2 bg-[#0c0d11] border border-[#262a32] rounded-lg text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50 resize-none"
                />
              </div>

              <div className="text-xs text-[#555]">
                Category: <span className="text-[#888]">{prodForm.category}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setProdModal(false)}
                className="px-4 py-2 text-sm text-[#888] hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProd}
                disabled={savingProd}
                className="flex items-center gap-2 px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-medium hover:bg-cyan-600 transition-colors disabled:opacity-50"
              >
                {savingProd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editProd ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
