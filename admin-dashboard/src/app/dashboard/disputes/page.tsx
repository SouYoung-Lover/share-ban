'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin, sendPushToUser } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatDate, formatCurrency } from '@/lib/utils';
import { AlertTriangle, CheckCircle, Loader2, RotateCcw, ArrowRight, MessageSquare, ZoomIn, X, Play } from 'lucide-react';

interface Dispute {
  id: string;
  order_id: string;
  buyer_id: string;
  seller_id: string;
  reason: string;
  description: string;
  evidence_urls: string[];
  status: string;
  resolution: string | null;
  admin_notes: string | null;
  created_at: string;
  resolved_at: string | null;
  order: {
    amount: number;
    status: string;
    listing: {
      price: number;
      product: {
        name: string;
      } | null;
    } | null;
  } | null;
  buyer: {
    full_name: string;
    email: string;
  } | null;
  seller: {
    full_name: string;
    email: string;
    shop_name: string | null;
  } | null;
}

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [processing, setProcessing] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [zoomedMedia, setZoomedMedia] = useState<string | null>(null);

  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    fetchDisputes();
  }, [filter]);

  const fetchDisputes = async () => {
    setLoading(true);
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      let query = supabaseAdmin
        .from('disputes')
        .select(`
          *,
          order:orders!order_id(amount, status, listing:listings!listing_id(price, product:products!product_id(name))),
          buyer:profiles!buyer_id(full_name, email),
          seller:profiles!seller_id(full_name, email, shop_name)
        `)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Error fetching disputes:', error.message);
      }
      setDisputes((data || []) as unknown as Dispute[]);
    } catch (err) {
      console.error('Disputes fetch exception:', err);
    } finally {
      clearTimeout(loadingTimeout.current);
      setLoading(false);
    }
  };
  useRefreshOnFocus(fetchDisputes);
  const resolveDispute = async (dispute: Dispute, resolution: 'refund_buyer' | 'release_seller') => {
    setProcessing(true);
    try {
      // Update dispute record
      const { error: disputeError } = await supabaseAdmin
        .from('disputes')
        .update({
          status: 'resolved',
          resolution,
          admin_notes: adminNotes || null,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', dispute.id);

      if (disputeError) throw disputeError;

      if (resolution === 'refund_buyer') {
        // Use refund_order RPC — releases key back to available + updates order
        const { error: rpcError } = await supabaseAdmin.rpc('refund_order', {
          p_order_id: dispute.order_id,
        });
        if (rpcError) throw rpcError;
      } else {
        // Use release_to_seller RPC — completes order, seller keeps funds
        const { error: rpcError } = await supabaseAdmin.rpc('release_to_seller', {
          p_order_id: dispute.order_id,
        });
        if (rpcError) throw rpcError;
      }

      // Notify buyer
      const buyerTitle = 'Dispute Resolved';
      const buyerBody = resolution === 'refund_buyer'
        ? 'Your dispute has been resolved in your favor. A refund will be issued.'
        : 'Your dispute has been resolved. The funds have been released to the seller.';
      await supabaseAdmin.from('notifications').insert({
        user_id: dispute.buyer_id,
        title: buyerTitle,
        body: buyerBody,
        type: 'dispute_resolved',
        data: { dispute_id: dispute.id, resolution },
      });
      await sendPushToUser(dispute.buyer_id, buyerTitle, buyerBody, { type: 'dispute_resolved', dispute_id: dispute.id, resolution });

      // Notify seller
      const sellerTitle = 'Dispute Resolved';
      const sellerBody = resolution === 'refund_buyer'
        ? 'A dispute on your order has been resolved. The buyer will be refunded.'
        : 'A dispute on your order has been resolved in your favor. Funds have been released.';
      await supabaseAdmin.from('notifications').insert({
        user_id: dispute.seller_id,
        title: sellerTitle,
        body: sellerBody,
        type: 'dispute_resolved',
        data: { dispute_id: dispute.id, resolution },
      });
      await sendPushToUser(dispute.seller_id, sellerTitle, sellerBody, { type: 'dispute_resolved', dispute_id: dispute.id, resolution });

      alert(
        resolution === 'refund_buyer'
          ? 'Dispute resolved: Buyer will be refunded.'
          : 'Dispute resolved: Funds released to seller.'
      );
      setSelectedDispute(null);
      setAdminNotes('');
      fetchDisputes();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const filters = [
    { key: 'open', label: 'Open' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'all', label: 'All' },
  ] as const;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
          <AlertTriangle className="w-6 h-6 text-red-400" />
          Dispute Resolution
        </h1>
        <p className="text-sm text-[#666] mt-1">Review and resolve transaction disputes</p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              filter === f.key
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'bg-[#14161d] text-[#888] border border-[#262a32] hover:border-[#33373f]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[40vh]">
          <Loader2 className="w-6 h-6 animate-spin text-red-400" />
        </div>
      ) : disputes.length === 0 ? (
        <div className="bg-[#14161d] border border-[#262a32] rounded-xl p-12 text-center text-[#666]">
          <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No {filter !== 'all' ? filter : ''} disputes</p>
        </div>
      ) : (
        <div className="space-y-3">
          {disputes.map((dispute) => (
            <div
              key={dispute.id}
              className={`bg-[#14161d] border rounded-xl p-5 cursor-pointer hover:border-[#33373f] transition-colors ${
                dispute.status === 'open' ? 'border-red-500/20' : 'border-[#262a32]'
              }`}
              onClick={() => {
                setSelectedDispute(dispute);
                setAdminNotes(dispute.admin_notes || '');
              }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-white">
                      {(dispute.order?.listing as any)?.product?.name || 'Unknown Listing'}
                    </h3>
                    <StatusBadge status={dispute.status} />
                    {dispute.resolution && (
                      <span className="text-xs text-[#666] capitalize">
                        → {dispute.resolution.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                    <div>
                      <span className="text-[#666]">Buyer:</span>
                      <p className="font-medium text-white">{dispute.buyer?.full_name || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Seller:</span>
                      <p className="font-medium text-white">{dispute.seller?.shop_name || dispute.seller?.full_name || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Amount:</span>
                      <p className="font-medium text-white">{formatCurrency(dispute.order?.amount || 0)}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Reason:</span>
                      <p className="font-medium capitalize text-white">{dispute.reason.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Filed:</span>
                      <p className="font-medium text-white">{formatDate(dispute.created_at)}</p>
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#444] ml-4 mt-2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolution Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#14161d] border border-[#262a32] rounded-2xl w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#262a32] flex items-center justify-between">
              <h3 className="font-semibold text-lg text-white">Dispute Details</h3>
              <button
                onClick={() => setSelectedDispute(null)}
                className="text-[#666] hover:text-white transition-colors text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-5">
              {/* Dispute info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-[#666] uppercase tracking-wide">Listing</label>
                <p className="font-medium mt-1 text-white">{(selectedDispute.order?.listing as any)?.product?.name || '—'}</p>
              </div>
              <div>
                <label className="text-xs text-[#666] uppercase tracking-wide">Amount</label>
                <p className="font-medium mt-1 text-lg text-white">
                    {formatCurrency(selectedDispute.order?.amount || 0)}
                  </p>
                </div>
              </div>

              {/* Parties */}
              <div className="grid grid-cols-2 gap-4 bg-[#0c0d11] rounded-lg p-4 border border-[#262a32]">
                <div>
                  <label className="text-xs text-[#666] uppercase tracking-wide">Buyer</label>
                  <p className="font-medium mt-1 text-white">{selectedDispute.buyer?.full_name}</p>
                  <p className="text-xs text-[#888]">{selectedDispute.buyer?.email}</p>
                </div>
                <div>
                  <label className="text-xs text-[#666] uppercase tracking-wide">Seller</label>
                  <p className="font-medium mt-1 text-white">
                    {selectedDispute.seller?.shop_name || selectedDispute.seller?.full_name}
                  </p>
                  <p className="text-xs text-[#888]">{selectedDispute.seller?.email}</p>
                </div>
              </div>

              {/* Reason & Description */}
              <div>
                <label className="text-xs text-[#666] uppercase tracking-wide">Reason</label>
                <p className="font-medium mt-1 capitalize text-white">
                  {selectedDispute.reason.replace(/_/g, ' ')}
                </p>
              </div>
              <div>
                <label className="text-xs text-[#666] uppercase tracking-wide">Buyer's Description</label>
                <div className="mt-1 bg-[#0c0d11] border border-[#262a32] rounded-lg p-3 text-sm text-white">
                  <MessageSquare className="w-3 h-3 inline mr-2 text-[#666]" />
                  {selectedDispute.description || 'No description provided.'}
                </div>
              </div>

              {/* Evidence */}
              {selectedDispute.evidence_urls && selectedDispute.evidence_urls.length > 0 && (
                <div>
                  <label className="text-xs text-[#666] uppercase tracking-wide mb-2 block">
                    Evidence ({selectedDispute.evidence_urls.length} file{selectedDispute.evidence_urls.length > 1 ? 's' : ''})
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {selectedDispute.evidence_urls.map((url, i) => {
                      const isVideo = /\.(mp4|mov|avi|webm)(\?|$)/i.test(url);
                      return (
                        <div key={i} className="space-y-1">
                          <span className="text-xs text-[#888]">{isVideo ? 'Video' : 'Image'} {i + 1}</span>
                          {isVideo ? (
                            <div className="relative rounded-lg overflow-hidden border border-[#262a32] bg-[#0c0d11]">
                              <video
                                src={url}
                                className="w-full h-32 object-cover"
                                controls
                              />
                            </div>
                          ) : (
                            <div
                              className="relative group cursor-pointer rounded-lg overflow-hidden border border-[#262a32] bg-[#0c0d11]"
                              onClick={() => setZoomedMedia(url)}
                            >
                              <img
                                src={url}
                                alt={`Evidence ${i + 1}`}
                                className="w-full h-32 object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <ZoomIn className="w-5 h-5 text-white" />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {(!selectedDispute.evidence_urls || selectedDispute.evidence_urls.length === 0) && (
                <div>
                  <label className="text-xs text-[#666] uppercase tracking-wide">Evidence</label>
                  <p className="text-sm text-[#555] mt-1">No evidence submitted.</p>
                </div>
              )}

              {selectedDispute.status === 'open' ? (
                <>
                  {/* Admin Notes */}
                  <div>
                    <label className="text-xs text-[#666] uppercase tracking-wide">
                      Admin Notes
                    </label>
                    <textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add notes about your decision..."
                      className="w-full mt-2 bg-[#0c0d11] border border-[#262a32] rounded-lg px-3 py-2 text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50 resize-none"
                      rows={3}
                    />
                  </div>

                  {/* Resolution Buttons */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => resolveDispute(selectedDispute, 'refund_buyer')}
                      disabled={processing}
                      className="py-3 rounded-lg bg-orange-500 text-white font-medium hover:bg-orange-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {processing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RotateCcw className="w-4 h-4" />
                      )}
                      Refund Buyer
                    </button>
                    <button
                      onClick={() => resolveDispute(selectedDispute, 'release_seller')}
                      disabled={processing}
                      className="py-3 rounded-lg bg-green-500 text-white font-medium hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {processing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      Release to Seller
                    </button>
                  </div>
                </>
              ) : (
                <div className="bg-[#0c0d11] border border-[#262a32] rounded-lg p-4">
                  <label className="text-xs text-[#666] uppercase tracking-wide">Resolution</label>
                  <p className="font-medium mt-1 capitalize text-white">
                    {selectedDispute.resolution?.replace(/_/g, ' ')}
                  </p>
                  {selectedDispute.admin_notes && (
                    <p className="text-sm text-[#888] mt-2">{selectedDispute.admin_notes}</p>
                  )}
                  {selectedDispute.resolved_at && (
                    <p className="text-xs text-[#555] mt-2">
                      Resolved {formatDate(selectedDispute.resolved_at)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Viewer */}
      {zoomedMedia && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md cursor-zoom-out"
          onClick={() => setZoomedMedia(null)}
        >
          <button
            onClick={() => setZoomedMedia(null)}
            className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors z-10"
          >
            <X className="w-8 h-8" />
          </button>
          <img
            src={zoomedMedia}
            alt="Evidence preview"
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    open: { bg: 'bg-red-500/10', text: 'text-red-400' },
    resolved: { bg: 'bg-green-500/10', text: 'text-green-400' },
  };
  const c = config[status] || config.open;
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text} capitalize`}>
      {status}
    </span>
  );
}
