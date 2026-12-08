'use client';

import { useEffect, useMemo, useState } from 'react';
import { organizerApi } from '../../../../lib/api';
import OrganizerSidebar from '@/components/EO/sidebarEO';

// Palet Warna Pink & Black
const STATUS_STYLE = {
  requested: 'bg-yellow-500/10 text-yellow-500 ring-yellow-500/20',
  processing: 'bg-blue-500/10 text-blue-400 ring-blue-500/20',
  succeeded: 'bg-green-500/10 text-green-400 ring-green-500/20',
  failed: 'bg-red-500/10 text-red-400 ring-red-500/20',
  rejected: 'bg-zinc-500/10 text-zinc-400 ring-zinc-500/20',
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${
        STATUS_STYLE[status] ?? STATUS_STYLE.rejected
      }`}
    >
      {status}
    </span>
  );
}

const FILTERS = ['all', 'requested', 'processing', 'succeeded', 'failed', 'rejected'];

/* ============================================================
   MODAL: Refund langsung per order (HANYA MODALNYA SAJA)
   ============================================================ */
function RefundOrderModal({ orderId, onClose, onSuccess }) {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState([]);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('info');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await organizerApi.getRefundableOrderTickets(orderId);
      setTickets(res.data ?? []);
    } catch (err) {
      setMsg(err.message);
      setMsgType('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const toggle = (tid) =>
    setSelected((prev) =>
      prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]
    );

  const total = tickets
    .filter((t) => selected.includes(t.id))
    .reduce((sum, t) => sum + t.price, 0);

  const handleSubmit = async () => {
    setMsg('');
    if (!reason.trim()) {
      setMsg('Reason wajib diisi.');
      setMsgType('error');
      return;
    }
    if (selected.length === 0) {
      setMsg('Pilih minimal 1 tiket.');
      setMsgType('error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await organizerApi.organizerRefund(orderId, {
        ticket_ids: selected,
        reason,
      });
      setMsg(`Refund #${res.data.id} berhasil dikirim ke Midtrans.`);
      setMsgType('success');
      setSelected([]);
      setReason('');
      await loadTickets();
      onSuccess?.(res.data);
    } catch (err) {
      setMsg(err.message);
      setMsgType('error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-pink-500/10">
        
        {/* Header Modal (Tanpa Sidebar) */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Refund Order #{orderId}
            </h2>
            <p className="text-xs text-zinc-400">
              Pilih tiket unused lalu kirim refund langsung ke Midtrans.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body Modal */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-6 md:grid-cols-3">
          <div className="md:col-span-2">
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              <div className="border-b border-zinc-800 bg-zinc-900/80 px-4 py-3">
                <h3 className="text-sm font-semibold text-pink-400">
                  Tiket Refundable {tickets.length > 0 && `(${tickets.length})`}
                </h3>
              </div>

              {loading && (
                <div className="space-y-2 p-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 animate-pulse rounded bg-zinc-800" />
                  ))}
                </div>
              )}

              {!loading && tickets.length === 0 && (
                <p className="p-8 text-center text-sm text-zinc-500">
                  Tidak ada tiket yang eligible untuk direfund.
                </p>
              )}

              {!loading && tickets.length > 0 && (
                <ul className="max-h-64 divide-y divide-zinc-800/50 overflow-y-auto">
                  {tickets.map((t) => {
                    const checked = selected.includes(t.id);
                    return (
                      <li key={t.id}>
                        <label
                          className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-800/50 ${
                            checked ? 'bg-pink-500/10' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(t.id)}
                            className="h-4 w-4 rounded border-zinc-700 bg-zinc-800 text-pink-500 focus:ring-pink-500 focus:ring-offset-zinc-900"
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-zinc-100">
                              Tiket #{t.id} — {t.tier_name}
                            </p>
                            <p className="text-xs capitalize text-zinc-500">
                              Status: {t.status}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-white">
                            Rp {t.price.toLocaleString('id-ID')}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
              <h3 className="mb-3 text-sm font-semibold text-pink-400">Ringkasan</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-zinc-400">Tiket dipilih</dt>
                  <dd className="font-medium text-white">{selected.length}</dd>
                </div>
                <div className="flex justify-between border-t border-zinc-800 pt-2">
                  <dt className="text-zinc-400">Total refund</dt>
                  <dd className="text-base font-bold text-pink-500">
                    Rp {total.toLocaleString('id-ID')}
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-zinc-300">
                Alasan Refund
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={4}
                placeholder="Contoh: Concert dibatalkan oleh organizer"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500"
              />
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-900/50 px-6 py-4">
          <div className="text-sm">
            {msg && (
              <span className={msgType === 'error' ? 'text-red-400' : 'text-green-400'}>
                {msg}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors"
            >
              Tutup
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || selected.length === 0}
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors shadow-lg shadow-pink-500/20"
            >
              {submitting ? 'Mengirim…' : 'Kirim Refund'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   HALAMAN UTAMA: daftar refund + sidebar
   ============================================================ */
export default function EORefundsPage() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('info');
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [refundOrderId, setRefundOrderId] = useState(null);

  const fetchRefunds = async () => {
    setLoading(true);
    try {
      const res = await organizerApi.getOrganizerRefunds();
      setRefunds(res.data ?? []);
    } catch (err) {
      setMsg(err.message);
      setMsgType('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRefunds();
  }, []);

  const handleApprove = async (id) => {
    setBusyId(id);
    setMsg('');
    try {
      await organizerApi.approveRefund(id);
      setMsg(`Refund #${id} berhasil dikirim ke Midtrans.`);
      setMsgType('success');
      await fetchRefunds();
    } catch (err) {
      setMsg(err.message);
      setMsgType('error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm('Yakin reject refund ini?')) return;
    setBusyId(id);
    setMsg('');
    try {
      await organizerApi.rejectRefund(id);
      setMsg(`Refund #${id} ditolak. Tiket dikembalikan ke unused.`);
      setMsgType('success');
      await fetchRefunds();
    } catch (err) {
      setMsg(err.message);
      setMsgType('error');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    return refunds.filter((r) => {
      const matchStatus = filter === 'all' || r.status === filter;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        String(r.id).includes(q) ||
        String(r.order_id).includes(q) ||
        (r.order?.concert?.title ?? '').toLowerCase().includes(q) ||
        (r.reason ?? '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [refunds, filter, query]);

  const counts = useMemo(() => {
    const c = { all: refunds.length };
    refunds.forEach((r) => (c[r.status] = (c[r.status] ?? 0) + 1));
    return c;
  }, [refunds]);

  return (
    // PEMBUNGKUS UTAMA: Flexbox untuk Sidebar + Konten
    <div className="flex min-h-screen bg-zinc-950 text-zinc-300">
      
      {/* 1. SIDEBAR DI KIRI */}
      <OrganizerSidebar />

      {/* 2. KONTEN UTAMA DI KANAN */}
      <main className="flex-1 overflow-x-hidden p-6 md:p-8">
        <div className="space-y-6 max-w-7xl mx-auto">
          
          {/* Header Halaman */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-white">Refund Requests</h1>
              <p className="mt-1 text-sm text-zinc-400">
                Kelola permintaan refund atau kirim refund langsung per order.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setRefundOrderId('')}
                className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-500 transition-colors shadow-lg shadow-pink-500/20"
              >
                + Refund Langsung
              </button>
              <button
                onClick={fetchRefunds}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-700 transition-colors"
              >
                ⟳ Refresh
              </button>
            </div>
          </div>

          {/* Alert Message */}
          {msg && (
            <div
              className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${
                msgType === 'error'
                  ? 'bg-red-500/10 text-red-400 ring-red-500/20'
                  : 'bg-green-500/10 text-green-400 ring-green-500/20'
              }`}
            >
              {msg}
            </div>
          )}

          {/* Toolbar Filter & Search */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3">
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    filter === f
                      ? 'bg-pink-600 text-white shadow-md shadow-pink-500/20'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {f} {counts[f] ? `(${counts[f]})` : ''}
                </button>
              ))}
            </div>
            <div className="ml-auto">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari refund / order / concert…"
                className="w-64 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white placeholder-zinc-500 focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500"
              />
            </div>
          </div>

          {/* Tabel */}
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-800">
                <thead className="bg-zinc-950/50">
                  <tr>
                    {['Refund', 'Concert', 'Order', 'Source', 'Tickets', 'Amount', 'Reason', 'Status', 'Aksi'].map(
                      (h) => (
                        <th
                          key={h}
                          className="whitespace-nowrap px-4 py-4 text-left text-xs font-semibold uppercase tracking-wide text-zinc-400"
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {loading &&
                    [1, 2, 3, 4].map((i) => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan={9} className="px-4 py-4">
                          <div className="h-4 w-full rounded bg-zinc-800" />
                        </td>
                      </tr>
                    ))}

                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-16 text-center text-sm text-zinc-500">
                        Tidak ada refund yang cocok dengan filter.
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    filtered.map((r) => {
                      const isBusy = busyId === r.id;
                      return (
                        <tr key={r.id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-white">
                            #{r.id}
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-300">
                            {r.order?.concert?.title ?? '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-zinc-400">
                            #{r.order_id}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs capitalize">
                            <span className="rounded bg-zinc-800 px-2 py-1 text-zinc-300 border border-zinc-700">
                              {r.source}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-400">
                            {r.items?.length
                              ? r.items.map((it) => `#${it.ticket_id}`).join(', ')
                              : '-'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-pink-400">
                            Rp {Number(r.amount).toLocaleString('id-ID')}
                          </td>
                          <td className="max-w-[220px] px-4 py-3 text-sm text-zinc-400">
                            <span className="line-clamp-2">{r.reason}</span>
                            {r.failure_reason && (
                              <div className="mt-1 text-xs text-red-400">{r.failure_reason}</div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <StatusBadge status={r.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm">
                            {r.status === 'requested' && (
                              <div className="flex gap-2">
                                <button
                                  disabled={isBusy}
                                  onClick={() => handleApprove(r.id)}
                                  className="rounded-lg bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-400 ring-1 ring-inset ring-green-500/20 hover:bg-green-500/20 disabled:opacity-50 transition-colors"
                                >
                                  {isBusy ? '…' : 'Approve'}
                                </button>
                                <button
                                  disabled={isBusy}
                                  onClick={() => handleReject(r.id)}
                                  className="rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 ring-1 ring-inset ring-red-500/20 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            {r.status === 'processing' && (
                              <span className="text-xs italic text-blue-400">Menunggu Midtrans…</span>
                            )}
                            {r.status === 'succeeded' && (
                              <span className="text-xs font-medium text-green-400">✓ Selesai</span>
                            )}
                            {r.status === 'failed' && (
                              <span className="text-xs font-medium text-red-400">✕ Gagal</span>
                            )}
                            {r.status === 'rejected' && (
                              <span className="text-xs font-medium text-zinc-500">Ditolak</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </main>

      {/* 3. MODAL (Dipanggil dari luar Main Content, tapi di dalam div utama) */}
      {refundOrderId !== null && (
        <RefundOrderModal
          orderId={refundOrderId}
          onClose={() => setRefundOrderId(null)}
          onSuccess={() => {
            fetchRefunds();
          }}
        />
      )}

    </div>
  );
}