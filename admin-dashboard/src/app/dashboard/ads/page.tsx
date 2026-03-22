'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { Megaphone, Plus, Trash2, Loader2, X, Check, GripVertical, Eye, EyeOff, Upload, ImageIcon } from 'lucide-react';

interface CarouselAd {
  id: string;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export default function AdsPage() {
  const [ads, setAds] = useState<CarouselAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const fetchAds = async () => {
    setLoading(true);
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      const { data, error } = await supabaseAdmin
        .from('carousel_ads')
        .select('*')
        .order('sort_order', { ascending: true });
      if (!error) setAds(data || []);
    } finally {
      setLoading(false);
      clearTimeout(loadingTimeout.current);
    }
  };

  useEffect(() => { fetchAds(); }, []);
  useRefreshOnFocus(fetchAds);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be re-selected
    e.target.value = '';

    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `ad_${Date.now()}.${ext}`;

      const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
        .from('ad-images')
        .upload(fileName, file, { contentType: file.type, upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from('ad-images')
        .getPublicUrl(uploadData.path);

      // Insert row into carousel_ads
      const { error: insertError } = await supabaseAdmin.from('carousel_ads').insert({
        title: '',
        tagline: '',
        image_url: publicUrl,
        is_active: true,
        sort_order: ads.length,
      });

      if (insertError) throw insertError;

      await fetchAds();
    } catch (err: any) {
      alert('Upload failed: ' + (err.message || err));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (ad: CarouselAd) => {
    if (!confirm('Delete this ad? This cannot be undone.')) return;
    setDeletingId(ad.id);
    try {
      // Delete the image from storage if it exists
      if (ad.image_url) {
        const path = ad.image_url.split('/ad-images/').pop();
        if (path) {
          await supabaseAdmin.storage.from('ad-images').remove([path]);
        }
      }
      await supabaseAdmin.from('carousel_ads').delete().eq('id', ad.id);
      setAds((prev) => prev.filter((a) => a.id !== ad.id));
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleActive = async (ad: CarouselAd) => {
    await supabaseAdmin.from('carousel_ads').update({ is_active: !ad.is_active }).eq('id', ad.id);
    setAds((prev) => prev.map((a) => a.id === ad.id ? { ...a, is_active: !a.is_active } : a));
  };

  const handleSortChange = async (ad: CarouselAd, newSort: number) => {
    await supabaseAdmin.from('carousel_ads').update({ sort_order: newSort }).eq('id', ad.id);
    setAds((prev) =>
      prev.map((a) => a.id === ad.id ? { ...a, sort_order: newSort } : a)
        .sort((a, b) => a.sort_order - b.sort_order)
    );
  };

  return (
    <div className="p-8">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleUpload}
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-cyan-400" />
            Ads Management
          </h1>
          <p className="text-sm text-[#666] mt-1">Manage carousel banner images on the mobile app home screen</p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? 'Uploading...' : 'Upload Image'}
        </button>
      </div>

      {/* Info */}
      <div className="mb-6 p-3 rounded-lg bg-[#14161d] border border-[#262a32] text-xs text-[#888]">
        💡 Recommended image size: <span className="text-white font-medium">1200 × 1050 px</span> (~1.14:1 ratio).
        PNG, JPG or WebP. Images are shown full-bleed in the mobile app carousel. Changes are live immediately.
      </div>

      {/* Ads Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        </div>
      ) : ads.length === 0 ? (
        <div className="text-center py-20 text-[#555]">
          <ImageIcon className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No carousel ads yet.</p>
          <p className="text-xs mt-1">Upload an image to create your first banner.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ads.map((ad) => (
            <div
              key={ad.id}
              className={`rounded-xl border overflow-hidden transition-colors ${
                ad.is_active ? 'border-[#262a32] bg-[#14161d]' : 'border-[#1a1c24] bg-[#0e1016] opacity-60'
              }`}
            >
              {/* Image preview */}
              <div className="aspect-[1.14/1] bg-[#0c0d11] relative">
                {ad.image_url ? (
                  <img
                    src={ad.image_url}
                    alt="Ad banner"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-[#333]" />
                  </div>
                )}
                {!ad.is_active && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="text-xs text-white/60 font-medium bg-black/60 px-2 py-1 rounded">Hidden</span>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between px-3 py-2.5">
                {/* Sort order */}
                <div className="flex items-center gap-1.5">
                  <GripVertical className="w-3.5 h-3.5 text-[#555]" />
                  <input
                    type="number"
                    value={ad.sort_order}
                    onChange={(e) => handleSortChange(ad, Number(e.target.value))}
                    min={0}
                    className="w-12 bg-[#0c0d11] border border-[#262a32] rounded px-1.5 py-0.5 text-xs text-white text-center focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div className="flex items-center gap-1">
                  {/* Toggle active */}
                  <button
                    onClick={() => handleToggleActive(ad)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                      ad.is_active
                        ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                        : 'bg-[#1a1c24] text-[#555] hover:bg-[#262a32]'
                    }`}
                  >
                    {ad.is_active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {ad.is_active ? 'Active' : 'Hidden'}
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(ad)}
                    disabled={deletingId === ad.id}
                    className="p-1.5 text-[#555] hover:text-red-400 transition-colors disabled:opacity-50"
                  >
                    {deletingId === ad.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

