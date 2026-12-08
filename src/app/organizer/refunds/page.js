
"use client"

import { useCallback, useEffect, useState } from "react"
import EoGuard from "@/components/EO/guardEO"
import OrganizerSidebar from "@/components/EO/sidebarEO"
import BackButton from "@/components/cards/back"
import { apiFetch, organizerApi } from "../../../../lib/api"

export default function RefundsPage() {
    const [refunds, setRefunds] = useState([])
    const [concerts, setConcerts] = useState([])
    const [selectedConcert, setSelectedConcert] = useState("")
    const [reason, setReason] = useState("Concert cancelled by organizer")
    const [loading, setLoading] = useState(false)
    const [actionId, setActionId] = useState(null)
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")

    const loadData = useCallback(async () => {
        try {
            setLoading(true)

            const [refundResult, concertResult] = await Promise.all([
                apiFetch("/eo/refunds"),
                organizerApi.getMyConcert()
            ])

            setRefunds(refundResult.data || [])

            const concertData = concertResult?.data?.data ?? concertResult?.data ?? []
            const items = Array.isArray(concertData)
                ? concertData
                : concertData.items || []

            setConcerts(items)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    const reviewRefund = async (id, action) => {
        try {
            setActionId(id)
            setError("")
            setMessage("")

            await apiFetch(`/eo/refunds/${id}/${action}`, {
                method: "POST"
            })

            setMessage(
                action === "approve"
                    ? "Refund sent to Midtrans."
                    : "Refund request rejected."
            )

            await loadData()
        } catch (err) {
            setError(err.message)
        } finally {
            setActionId(null)
        }
    }

    const refundAll = async () => {
        if (!selectedConcert) {
            setError("Select a concert first.")
            return
        }

        if (!reason.trim()) {
            setError("Refund reason is required.")
            return
        }

        const confirmed = window.confirm(
            "Start refunds for all eligible unused tickets in this cancelled concert?"
        )

        if (!confirmed) return

        try {
            setLoading(true)
            setError("")
            setMessage("")

            const result = await apiFetch(
                `/eo/concerts/${selectedConcert}/refund-all`,
                {
                    method: "POST",
                    body: JSON.stringify({ reason })
                }
            )

            setMessage(
                `Refund processing started for ${result.data.total_orders} orders.`
            )

            await loadData()
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const formatRupiah = value =>
        new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0
        }).format(Number(value || 0))

    const statusConfig = {
        requested: {
            label: "Awaiting review",
            color: "text-amber-300",
            bg: "bg-amber-400/10",
            dot: "bg-amber-400"
        },
        processing: {
            label: "Processing",
            color: "text-blue-300",
            bg: "bg-blue-400/10",
            dot: "bg-blue-400"
        },
        succeeded: {
            label: "Completed",
            color: "text-emerald-300",
            bg: "bg-emerald-400/10",
            dot: "bg-emerald-400"
        },
        rejected: {
            label: "Rejected",
            color: "text-red-300",
            bg: "bg-red-400/10",
            dot: "bg-red-400"
        },
        failed: {
            label: "Failed",
            color: "text-red-300",
            bg: "bg-red-400/10",
            dot: "bg-red-400"
        }
    }

    const getStatus = status =>
        statusConfig[status] || {
            label: status || "Unknown",
            color: "text-gray-300",
            bg: "bg-white/5",
            dot: "bg-gray-400"
        }

    const pendingCount = refunds.filter(r => r.status === "requested").length
    const processingCount = refunds.filter(r => r.status === "processing").length
    const completedCount = refunds.filter(r => r.status === "succeeded").length

    const cancelledConcerts = concerts.filter(c => c.status === "cancelled")

    return (
        <EoGuard>
            <div className="min-h-screen bg-[#101010] text-white flex">
                <OrganizerSidebar />

                <main className="flex-1 min-w-0 px-5 lg:px-10 py-8 lg:py-10">
                    <div className="max-w-7xl mx-auto">

                        {/* Header */}
                        <div className="mb-9">
                            <BackButton className="mb-6" />

                            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                                <div>
                                    <p className="text-[#FBADCC] text-xs font-semibold uppercase tracking-[0.2em] mb-3">
                                        Finance & Operations
                                    </p>
                                    <h1 className="text-3xl lg:text-4xl font-bold tracking-tight">
                                        Refund Management
                                    </h1>
                                    <p className="text-sm text-gray-400 mt-2 max-w-xl">
                                        Review customer refund requests and manage refunds for cancelled events.
                                    </p>
                                </div>

                                <button
                                    onClick={loadData}
                                    disabled={loading}
                                    className="self-start sm:self-auto px-4 py-2.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-sm text-gray-300 transition disabled:opacity-40"
                                >
                                    ↻ Refresh data
                                </button>
                            </div>
                        </div>

                        {/* Notifications */}
                        {error && (
                            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl border border-red-500/20 bg-red-500/[0.07] text-red-300 text-sm">
                                <span className="text-lg">!</span>
                                <p>{error}</p>
                            </div>
                        )}

                        {message && (
                            <div className="mb-5 flex items-start gap-3 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-300 text-sm">
                                <span className="text-lg">✓</span>
                                <p>{message}</p>
                            </div>
                        )}

                        {/* Overview */}
                        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
                            <div className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5">
                                <div className="flex justify-between items-center">
                                    <p className="text-sm text-gray-400">Awaiting review</p>
                                    <span className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center text-amber-300">
                                        ◷
                                    </span>
                                </div>
                                <p className="text-3xl font-bold mt-4 tabular-nums">
                                    {pendingCount}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Customer requests
                                </p>
                            </div>

                            <div className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5">
                                <div className="flex justify-between items-center">
                                    <p className="text-sm text-gray-400">Processing</p>
                                    <span className="w-8 h-8 rounded-lg bg-blue-400/10 flex items-center justify-center text-blue-300">
                                        ↻
                                    </span>
                                </div>
                                <p className="text-3xl font-bold mt-4 tabular-nums">
                                    {processingCount}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Sent to payment provider
                                </p>
                            </div>

                            <div className="rounded-2xl border border-white/[0.07] bg-[#191919] p-5">
                                <div className="flex justify-between items-center">
                                    <p className="text-sm text-gray-400">Completed</p>
                                    <span className="w-8 h-8 rounded-lg bg-emerald-400/10 flex items-center justify-center text-emerald-300">
                                        ✓
                                    </span>
                                </div>
                                <p className="text-3xl font-bold mt-4 tabular-nums">
                                    {completedCount}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Successfully refunded
                                </p>
                            </div>
                        </section>

                        {/* Event-wide refund */}
                        <section className="rounded-2xl border border-[#FBADCC]/20 bg-gradient-to-br from-[#241b20] to-[#191719] p-5 sm:p-7 mb-11">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                                <div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-[#FBADCC] text-lg">↗</span>
                                        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#FBADCC]">
                                            Bulk operation
                                        </p>
                                    </div>
                                    <h2 className="text-xl font-bold">
                                        Event-wide refunds
                                    </h2>
                                    <p className="text-sm text-gray-400 mt-1">
                                        Start refunds for eligible tickets from a cancelled concert.
                                    </p>
                                </div>

                                <span className="text-xs px-3 py-1.5 rounded-full bg-[#FBADCC]/10 text-[#FBADCC] border border-[#FBADCC]/20 w-fit">
                                    Organizer action
                                </span>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_auto] gap-4 items-end">
                                <div>
                                    <label className="block text-xs text-gray-400 mb-2">
                                        Cancelled concert
                                    </label>
                                    <select
                                        value={selectedConcert}
                                        onChange={e => setSelectedConcert(e.target.value)}
                                        className="w-full bg-[#151515] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#FBADCC]/60 transition"
                                    >
                                        <option value="">Select a concert</option>
                                        {cancelledConcerts.map(c => (
                                            <option key={c.id} value={c.id}>
                                                {c.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs text-gray-400 mb-2">
                                        Refund reason
                                    </label>
                                    <input
                                        value={reason}
                                        onChange={e => setReason(e.target.value)}
                                        className="w-full bg-[#151515] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#FBADCC]/60 transition"
                                        placeholder="Enter refund reason"
                                    />
                                </div>

                                <button
                                    onClick={refundAll}
                                    disabled={loading || !selectedConcert || !reason.trim()}
                                    className="px-5 py-3 rounded-xl bg-[#FBADCC] hover:bg-[#f99abd] text-black font-semibold text-sm transition disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                                >
                                    {loading ? "Processing..." : "Start refunds"}
                                </button>
                            </div>

                            <div className="flex items-start gap-2 mt-5 pt-5 border-t border-white/[0.07]">
                                <span className="text-gray-500 text-sm">ⓘ</span>
                                <p className="text-xs text-gray-500 leading-relaxed">
                                    Only unused tickets from paid orders are included. Each original payment is refunded separately through Midtrans.
                                </p>
                            </div>
                        </section>

                        {/* Customer requests */}
                        <section>
                            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
                                <div>
                                    <p className="text-xs text-[#FBADCC] font-semibold uppercase tracking-[0.15em] mb-2">
                                        Request inbox
                                    </p>
                                    <h2 className="text-xl font-bold">
                                        Customer refund requests
                                    </h2>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Review and manage refund applications.
                                    </p>
                                </div>

                                <span className="text-xs text-gray-500">
                                    {refunds.length} total requests
                                </span>
                            </div>

                            {loading && refunds.length === 0 ? (
                                <div className="rounded-2xl border border-white/[0.07] bg-[#191919] p-10 text-center">
                                    <div className="animate-pulse text-gray-400 text-sm">
                                        Loading refund requests...
                                    </div>
                                </div>
                            ) : refunds.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-white/10 bg-[#171717] p-12 text-center">
                                    <div className="w-12 h-12 mx-auto rounded-2xl bg-white/[0.04] flex items-center justify-center text-2xl text-gray-500 mb-4">
                                        ↻
                                    </div>
                                    <h3 className="font-semibold text-gray-200">
                                        No refund requests yet
                                    </h3>
                                    <p className="text-sm text-gray-500 mt-2">
                                        Customer refund applications will appear here.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {refunds.map(refund => {
                                        const status = getStatus(refund.status)

                                        return (
                                            <article
                                                key={refund.id}
                                                className="group rounded-2xl border border-white/[0.07] bg-[#191919] p-5 sm:p-6 hover:border-white/[0.14] transition"
                                            >
                                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-3">
                                                            <h3 className="font-semibold text-white">
                                                                Refund #{refund.id}
                                                            </h3>

                                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${status.bg} ${status.color}`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                                                                {status.label}
                                                            </span>
                                                        </div>

                                                        <p className="text-sm text-gray-400 mt-2 truncate">
                                                            {refund.order?.concert?.title || "Concert"}
                                                        </p>
                                                        <p className="text-xs text-gray-600 mt-1">
                                                            Order #{refund.order_id}
                                                        </p>
                                                    </div>

                                                    <div className="sm:text-right">
                                                        <p className="text-xl font-bold text-[#FBADCC] tabular-nums">
                                                            {formatRupiah(refund.amount)}
                                                        </p>
                                                        <p className="text-[11px] text-gray-500 mt-1">
                                                            Refund amount
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-5 border-t border-white/[0.06]">
                                                    <div>
                                                        <p className="text-[11px] uppercase tracking-wider text-gray-500 mb-1">
                                                            Reason
                                                        </p>
                                                        <p className="text-sm text-gray-300">
                                                            {refund.reason || "No reason provided"}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <p className="text-[11px] uppercase tracking-wider text-gray-500 mb-1">
                                                            Request source
                                                        </p>
                                                        <p className="text-sm text-gray-300 capitalize">
                                                            {refund.source || "Customer"}
                                                        </p>
                                                    </div>
                                                </div>

                                                {refund.status === "requested" && (
                                                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-5 pt-5 border-t border-white/[0.06]">
                                                        <button
                                                            onClick={() => reviewRefund(refund.id, "reject")}
                                                            disabled={actionId === refund.id}
                                                            className="px-5 py-2.5 rounded-xl border border-red-500/20 text-red-300 hover:bg-red-500/10 text-sm font-medium transition disabled:opacity-40"
                                                        >
                                                            {actionId === refund.id ? "Please wait..." : "Reject request"}
                                                        </button>

                                                        <button
                                                            onClick={() => reviewRefund(refund.id, "approve")}
                                                            disabled={actionId === refund.id}
                                                            className="px-5 py-2.5 rounded-xl bg-[#FBADCC] hover:bg-[#f99abd] text-black text-sm font-semibold transition disabled:opacity-40"
                                                        >
                                                            {actionId === refund.id ? "Please wait..." : "Approve refund"}
                                                        </button>
                                                    </div>
                                                )}
                                                {refund.status !== "requested" && (
                                                    <span>
                                                        {refund.status === "processing" && "Processing"}
                                                        {refund.status === "succeeded" && "Refund Successful"}
                                                        {refund.status === "failed" && "Refund Failed"}
                                                        {refund.status === "rejected" && "Rejected"}
                                                    </span>
                                                )}
                                            </article>
                                        )
                                    })}
                                </div>
                            )}
                        </section>
                    </div>
                </main>
            </div>
        </EoGuard>
    )
}
