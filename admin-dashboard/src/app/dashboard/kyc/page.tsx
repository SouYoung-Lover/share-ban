'use client';

import { useEffect, useState, useRef } from 'react';
import { supabaseAdmin, sendPushToUser } from '@/lib/supabase';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { formatDate } from '@/lib/utils';
import { ShieldCheck, CheckCircle, XCircle, Eye, Loader2, ExternalLink, ZoomIn, X } from 'lucide-react';

interface KycApplication {
  id: string;
  user_id: string;
  business_name: string;
  business_type: string;
  country: string | null;
  phone: string | null;
  document_type: string | null;
  document_front_url: string | null;
  document_back_url: string | null;
  selfie_url: string | null;
  company_reg_number: string | null;
  company_address: string | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  profile: {
    full_name: string;
    email: string;
  } | null;
}

export default function KycPage() {
  const [applications, setApplications] = useState<KycApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [selectedApp, setSelectedApp] = useState<KycApplication | null>(null);
  const [processing, setProcessing] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  const loadingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    fetchApplications();
  }, [filter]);

  const fetchApplications = async () => {
    setLoading(true);
    clearTimeout(loadingTimeout.current);
    loadingTimeout.current = setTimeout(() => setLoading(false), 10000);
    try {
      let query = supabaseAdmin
        .from('seller_kyc')
        .select('*, profile:profiles!user_id(full_name, email)')
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Error fetching KYC:', error.message);
      }
      setApplications((data || []) as unknown as KycApplication[]);
    } catch (err) {
      console.error('KYC fetch exception:', err);
    } finally {
      clearTimeout(loadingTimeout.current);
      setLoading(false);
    }
  };
  useRefreshOnFocus(fetchApplications);
  const handleApprove = async (app: KycApplication) => {
    setProcessing(true);
    try {
      // Update KYC status
      const { error: kycError } = await supabaseAdmin
        .from('seller_kyc')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', app.id);

      if (kycError) throw kycError;

      // Update user role to seller
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .update({ role: 'seller' })
        .eq('id', app.user_id);

      if (profileError) throw profileError;

      // Notify the user
      const approveTitle = 'KYC Approved!';
      const approveBody = 'Your seller application has been approved. You can now start listing products on Share-Ban.';
      await supabaseAdmin.from('notifications').insert({
        user_id: app.user_id,
        title: approveTitle,
        body: approveBody,
        type: 'kyc_approved',
      });
      await sendPushToUser(app.user_id, approveTitle, approveBody, { type: 'kyc_approved' });

      alert('KYC approved! User is now a seller.');
      setSelectedApp(null);
      fetchApplications();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (app: KycApplication) => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason.');
      return;
    }
    setProcessing(true);
    try {
      const { error } = await supabaseAdmin
        .from('seller_kyc')
        .update({
          status: 'rejected',
          rejection_reason: rejectionReason,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', app.id);

      if (error) throw error;

      // Notify the user
      const rejectTitle = 'KYC Application Update';
      const rejectBody = `Your seller application was not approved. Reason: ${rejectionReason}`;
      await supabaseAdmin.from('notifications').insert({
        user_id: app.user_id,
        title: rejectTitle,
        body: rejectBody,
        type: 'kyc_rejected',
        data: { reason: rejectionReason },
      });
      await sendPushToUser(app.user_id, rejectTitle, rejectBody, { type: 'kyc_rejected', reason: rejectionReason });

      alert('KYC rejected.');
      setSelectedApp(null);
      setRejectionReason('');
      fetchApplications();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const filters = [
    { key: 'pending', label: 'Pending', count: 0 },
    { key: 'approved', label: 'Approved', count: 0 },
    { key: 'rejected', label: 'Rejected', count: 0 },
    { key: 'all', label: 'All', count: 0 },
  ] as const;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
          <ShieldCheck className="w-6 h-6 text-cyan-400" />
          KYC Review Queue
        </h1>
        <p className="text-sm text-[#666] mt-1">Review and approve seller applications</p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              filter === f.key
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'bg-[#14161d] text-[#888] border border-[#262a32] hover:border-[#33373f]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[40vh]">
          <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-[#14161d] border border-[#262a32] rounded-xl p-12 text-center text-[#666]">
          <ShieldCheck className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No {filter !== 'all' ? filter : ''} applications</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-[#14161d] border border-[#262a32] rounded-xl p-5 hover:border-[#33373f] transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-white">{app.business_name}</h3>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-[#666]">Applicant:</span>
                      <p className="font-medium text-white">{app.profile?.full_name || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Email:</span>
                      <p className="font-medium text-white">{app.profile?.email || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Type:</span>
                      <p className="font-medium capitalize text-white">{app.business_type || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Phone:</span>
                      <p className="font-medium text-white">{app.phone || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Country:</span>
                      <p className="font-medium text-white">{app.country || '—'}</p>
                    </div>
                    <div>
                      <span className="text-[#666]">Document:</span>
                      <p className="font-medium text-white capitalize">{app.document_type?.replace('_', ' ') || '—'}</p>
                    </div>
                    {app.business_type === 'company' && (
                      <div className="md:col-span-2">
                        <span className="text-[#666]">Reg. Number:</span>
                        <p className="font-medium text-white">{app.company_reg_number || '—'}</p>
                      </div>
                    )}
                    <div>
                      <span className="text-[#666]">Applied:</span>
                      <p className="font-medium text-white">{formatDate(app.created_at)}</p>
                    </div>
                  </div>
                  {app.rejection_reason && (
                    <p className="mt-2 text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">
                      Rejected: {app.rejection_reason}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => {
                      setSelectedApp(app);
                      setRejectionReason('');
                    }}
                    className="p-2 rounded-lg bg-[#1a1c24] hover:bg-[#22252d] transition-colors"
                    title="Review"
                  >
                    <Eye className="w-4 h-4 text-white" />
                  </button>
                  {app.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleApprove(app)}
                        disabled={processing}
                        className="p-2 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                        title="Approve"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setSelectedApp(app)}
                        className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                        title="Reject"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#14161d] border border-[#262a32] rounded-2xl w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#262a32] flex items-center justify-between">
              <h3 className="font-semibold text-lg text-white">KYC Review</h3>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-[#666] hover:text-white transition-colors text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Applicant Info */}
              <div className="bg-[#0c0d11] rounded-xl p-4 border border-[#262a32] space-y-3">
                <p className="text-xs text-[#666] uppercase tracking-widest font-semibold">Applicant</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-[#666] block">Full Name</span>
                    <p className="font-medium text-white mt-0.5">{selectedApp.profile?.full_name || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#666] block">Email</span>
                    <p className="font-medium text-white mt-0.5">{selectedApp.profile?.email || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#666] block">Phone</span>
                    <p className="font-medium text-white mt-0.5">{selectedApp.phone || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#666] block">Country</span>
                    <p className="font-medium text-white mt-0.5">{selectedApp.country || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#666] block">Applied</span>
                    <p className="font-medium text-white mt-0.5">{formatDate(selectedApp.created_at)}</p>
                  </div>
                </div>
              </div>

              {/* Business Info */}
              <div className="bg-[#0c0d11] rounded-xl p-4 border border-[#262a32] space-y-3">
                <p className="text-xs text-[#666] uppercase tracking-widest font-semibold">Business</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-[#666] block">Business Name</span>
                    <p className="font-medium text-white mt-0.5">{selectedApp.business_name}</p>
                  </div>
                  <div>
                    <span className="text-[#666] block">Business Type</span>
                    <p className="font-medium text-white mt-0.5 capitalize">{selectedApp.business_type}</p>
                  </div>
                  {selectedApp.business_type === 'company' && (
                    <>
                      <div>
                        <span className="text-[#666] block">Reg. Number</span>
                        <p className="font-medium text-white mt-0.5">{selectedApp.company_reg_number || '—'}</p>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[#666] block">Company Address</span>
                        <p className="font-medium text-white mt-0.5 whitespace-pre-line">{selectedApp.company_address || '—'}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Document Info */}
              <div className="bg-[#0c0d11] rounded-xl p-4 border border-[#262a32] space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#666] uppercase tracking-widest font-semibold">Verification Document</p>
                  <span className="text-xs text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full capitalize">
                    {selectedApp.document_type?.replace('_', ' ') || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {selectedApp.document_front_url && (
                    <div className="space-y-1">
                      <span className="text-xs text-[#888]">
                        {selectedApp.document_type === 'passport' ? 'Passport Page' : 'ID Front'}
                      </span>
                      <div
                        className="relative group cursor-pointer rounded-lg overflow-hidden border border-[#262a32] bg-[#0c0d11]"
                        onClick={() => setZoomedImage(selectedApp.document_front_url)}
                      >
                        <img
                          src={selectedApp.document_front_url}
                          alt="Document Front"
                          className="w-full h-32 object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <ZoomIn className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedApp.document_back_url && (
                    <div className="space-y-1">
                      <span className="text-xs text-[#888]">ID Back</span>
                      <div
                        className="relative group cursor-pointer rounded-lg overflow-hidden border border-[#262a32] bg-[#0c0d11]"
                        onClick={() => setZoomedImage(selectedApp.document_back_url)}
                      >
                        <img
                          src={selectedApp.document_back_url}
                          alt="ID Back"
                          className="w-full h-32 object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <ZoomIn className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedApp.selfie_url && (
                    <div className="space-y-1">
                      <span className="text-xs text-[#888]">Selfie with ID</span>
                      <div
                        className="relative group cursor-pointer rounded-lg overflow-hidden border border-[#262a32] bg-[#0c0d11]"
                        onClick={() => setZoomedImage(selectedApp.selfie_url)}
                      >
                        <img
                          src={selectedApp.selfie_url}
                          alt="Selfie"
                          className="w-full h-32 object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <ZoomIn className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                {!selectedApp.document_front_url && !selectedApp.document_back_url && !selectedApp.selfie_url && (
                  <p className="text-sm text-[#555] mt-2">No documents uploaded yet.</p>
                )}
              </div>

              {selectedApp.status === 'pending' && (
                <>
                  <div>
                    <label className="text-xs text-[#666] uppercase tracking-wide">
                      Rejection Reason (optional)
                    </label>
                    <textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter reason if rejecting..."
                      className="w-full mt-2 bg-[#0c0d11] border border-[#262a32] rounded-lg px-3 py-2 text-sm text-white placeholder-[#444] focus:outline-none focus:border-cyan-500/50 resize-none"
                      rows={3}
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => handleApprove(selectedApp)}
                      disabled={processing}
                      className="flex-1 py-2.5 rounded-lg bg-green-500 text-white font-medium hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {processing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(selectedApp)}
                      disabled={processing}
                      className="flex-1 py-2.5 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {processing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      Reject
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Viewer */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md cursor-zoom-out"
          onClick={() => setZoomedImage(null)}
        >
          <button
            onClick={() => setZoomedImage(null)}
            className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors z-10"
          >
            <X className="w-8 h-8" />
          </button>
          <img
            src={zoomedImage}
            alt="Document preview"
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
    pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-400' },
    approved: { bg: 'bg-green-500/10', text: 'text-green-400' },
    rejected: { bg: 'bg-red-500/10', text: 'text-red-400' },
  };
  const c = config[status] || config.pending;
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text} capitalize`}>
      {status}
    </span>
  );
}
