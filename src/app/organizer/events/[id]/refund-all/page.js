'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { organizerApi } from '../../../../../lib/api';

export default function ConcertRefundAllPage() {
  const { id } = useParams();
  const router = useRouter();
  const [reason, setReason] = useState('Concert cancelled by organizer');
  const [result, setResult] = useState(null);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('info');
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const handleRefundAll = async () => {
    if (!confirmed) {
      setMsg('Centang konfirmasi terlebih dahulu.');
      setMsgType('error');
      return;
    }
    setLoading(true);
    setMsg('');
    try {
      const res = await organizerApi.refundAllConcertTickets(id, { reason });
      setResult(res.data);
      setMsg('Proses refund massal dimulai.');
      setMsgType('success');
    } catch (err) {
      setMsg(err.message);
      setMsgType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-6">
      <div>
        <button
          onClick={() => router.back()}
          className="mb-2 text-sm text-indigo-600 hover:underline"
        >
          ← Kembali
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          Refund Massal — Concert #{id}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Refund seluruh tiket <strong>unused</strong> dari order <strong>paid</strong> pada concert ini.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm text-amber-800">
          ⚠️ Aksi ini akan membuat refund untuk <strong>setiap order</strong> yang masih
          memiliki tiket unused. Pastikan concert sudah berstatus <strong>cancelled</strong>{' '}
          sebelum menjalankan.
        </p>
      </div>

      {msg && (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            msgType === 'error'
              ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
              : 'bg-green-50 text-green-700 ring-1 ring-green-200'
          }`}
        >
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Alasan Refund
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <label className="mt-4 flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Saya mengerti dan ingin melanjutkan refund massal.</span>
            </label>
            <button
              onClick={handleRefundAll}
              disabled={loading || !confirmed}
              className="mt-4 w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Memproses…' : 'Mulai Refund Massal'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-2">
          {!result ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center text-sm text-gray-500">
              Hasil refund massal akan muncul di sini.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
                <h2 className="text-sm font-semibold text-gray-700">
                  Hasil — {result.total_orders} order diproses
                </h2>
              </div>
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-500">
                      Order
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-500">
                      Refund
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-500">
                      Status
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-500">
                      Pesan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.results.map((r, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2 font-medium text-gray-900">
                        #{r.order_id}
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        {r.refund_id ? `#${r.refund_id}` : '-'}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            r.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-600">
                        {r.message ?? '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}