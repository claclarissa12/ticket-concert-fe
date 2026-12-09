
"use client"

import AdminGuard from "@/components/admin/guardAdmin"
import SidebarAdmin from "@/components/admin/sidebarADM"
import { useCallback, useEffect, useState } from "react"
import { adminApi } from "../../../../lib/api"

const formatRupiah = value =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(value || 0))

const formatDate = value => {
    if (!value) return "-"
    return new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
}

const unwrap = response => {
    let data = response?.data ?? response
    if (data?.data !== undefined) data = data.data
    return data
}

const getItems = response => {
    const data = unwrap(response)
    if (Array.isArray(data)) return data
    return data?.items ?? data?.rows ?? []
}

const statusStyle = status => {
    const styles = {
        holding: "bg-yellow-500/15 text-yellow-400",
        waiting_period: "bg-yellow-500/15 text-yellow-400",
        ready_for_review: "bg-blue-500/15 text-blue-400",
        approved: "bg-purple-500/15 text-purple-400",
        processing: "bg-orange-500/15 text-orange-400",
        paid: "bg-green-500/15 text-green-400",
        disputed: "bg-red-500/15 text-red-400",
        cancelled: "bg-gray-500/15 text-gray-400",
    }

    return styles[String(status || "").toLowerCase()] ||
        "bg-gray-500/15 text-gray-400"
}

export default function AdminSettlementsPage() {
    const [settlements, setSettlements] = useState([])
    const [concerts, setConcerts] = useState([])
    const [selectedConcertId, setSelectedConcertId] = useState("")
    const [filter, setFilter] = useState("all")
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState(false)
    const [error, setError] = useState("")
    const [message, setMessage] = useState("")

    const fetchSettlements = useCallback(async () => {
        try {
            setLoading(true)
            setError("")

            const params = filter === "all" ? {} : { status: filter }
            const response = await adminApi.getSettlements(params)

            setSettlements(getItems(response))
        } catch (err) {
            setError(err.message || "Failed to load settlements")
            setSettlements([])
        } finally {
            setLoading(false)
        }
    }, [filter])

    const fetchConcerts = useCallback(async () => {
        try {
            const response = await adminApi.getConcert()
            setConcerts(getItems(response))
        } catch (err) {
            console.error("Failed to load concerts:", err)
        }
    }, [])

    useEffect(() => {
        fetchSettlements()
    }, [fetchSettlements])

    useEffect(() => {
        fetchConcerts()
    }, [fetchConcerts])

    const runAction = async (action, successMessage) => {
        try {
            setActionLoading(true)
            setError("")
            setMessage("")

            await action()

            setMessage(successMessage)
            await fetchSettlements()
            await fetchConcerts()
        } catch (err) {
            setError(err.message || "Action failed")
        } finally {
            setActionLoading(false)
        }
    }

    const handleFinishConcert = () => {
        if (!selectedConcertId) {
            setError("Please select a concert first.")
            return
        }

        const concert = concerts.find(
            item => String(item.id) === String(selectedConcertId)
        )

        const confirmed = window.confirm(
            `Mark "${concert?.title || "this concert"}" as finished?`
        )

        if (!confirmed) return

        runAction(
            () => adminApi.finishConcert(selectedConcertId),
            "Concert marked as finished."
        )
    }

    const handleRefresh = id => {
        runAction(
            () => adminApi.refreshSettlement(id),
            "Settlement calculation refreshed."
        )
    }

    const handleApprove = id => {
        if (!window.confirm("Approve this settlement?")) return

        runAction(
            () => adminApi.approveSettlement(id),
            "Settlement approved."
        )
    }

    const handleMarkPaid = id => {
        const reference = window.prompt(
            "Enter payout reference (optional):"
        )

        if (reference === null) return

        if (!window.confirm(
            "Record this settlement as paid? This only updates the platform record."
        )) return

        runAction(
            () => adminApi.markSettlementPaid(id, reference),
            "Payout recorded successfully."
        )
    }

    const totalFees = settlements.reduce(
        (sum, item) => sum + Number(item.platform_fee_amount ?? 0),
        0
    )

    const totalPayout = settlements.reduce(
        (sum, item) => sum + Number(item.eo_net_amount ?? 0),
        0
    )

    const waitingCount = settlements.filter(item =>
        ["holding", "waiting_period", "ready_for_review", "disputed"]
            .includes(String(item.status || "").toLowerCase())
    ).length

    return (
        <AdminGuard>
            <div className="min-h-screen flex bg-[#131313] text-white">
                <SidebarAdmin />

                <main className="flex-1 min-w-0 overflow-x-hidden">
                    <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8">

                        {/* Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold">
                                    Settlements
                                </h1>
                                <p className="text-gray-400 text-sm mt-2">
                                    Review concert revenue, platform fees, and EO payouts.
                                </p>
                            </div>

                            <button
                                onClick={fetchSettlements}
                                disabled={loading}
                                className="px-4 py-2.5 rounded-xl border border-[#444] text-sm hover:bg-[#272727] disabled:opacity-50"
                            >
                                {loading ? "Refreshing..." : "Refresh data"}
                            </button>
                        </div>

                        {/* Notifications */}
                        {error && (
                            <div className="mb-5 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm">
                                {error}
                            </div>
                        )}

                        {message && (
                            <div className="mb-5 p-4 rounded-xl border border-green-500/30 bg-green-500/10 text-green-400 text-sm">
                                {message}
                            </div>
                        )}

                        {/* Summary cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
                            <div className="bg-[#272727] border border-[#333] rounded-2xl p-5">
                                <p className="text-sm text-gray-400">
                                    Eligible Revenue
                                </p>
                                <p className="text-xl font-bold text-white mt-2">
                                    {loading ? "..." : formatRupiah(totalPayout)}
                                </p>
                            </div>

                            <div className="bg-[#272727] border border-[#333] rounded-2xl p-5">
                                <p className="text-sm text-gray-400">
                                    Platform Fees
                                </p>
                                <p className="text-xl font-bold text-[#FBADCC] mt-2">
                                    {loading ? "..." : formatRupiah(totalFees)}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    3.5% of eligible revenue
                                </p>
                            </div>

                            <div className="bg-[#272727] border border-[#333] rounded-2xl p-5">
                                <p className="text-sm text-gray-400">
                                    EO Net Payout
                                </p>
                                <p className="text-xl font-bold text-green-400 mt-2">
                                    {loading ? "..." : formatRupiah(totalPayout)}
                                </p>
                            </div>

                            <div className="bg-[#272727] border border-[#333] rounded-2xl p-5">
                                <p className="text-sm text-gray-400">
                                    Waiting / Ready
                                </p>
                                <p className="text-2xl font-bold mt-2">
                                    {loading ? "..." : waitingCount}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Settlements requiring review
                                </p>
                            </div>
                        </div>

                        {/* Finish concert */}
                        <section className="bg-[#272727] border border-[#333] rounded-2xl p-5 mb-8">
                            <div className="mb-4">
                                <h2 className="font-semibold">
                                    Concert completion
                                </h2>
                                <p className="text-sm text-gray-400 mt-1">
                                    Mark a concert as finished to begin its settlement holding period.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <select
                                    value={selectedConcertId}
                                    onChange={e => setSelectedConcertId(e.target.value)}
                                    className="flex-1 min-w-0 px-4 py-3 bg-[#1a1a1a] border border-[#444] rounded-xl text-sm outline-none focus:border-[#FBADCC]"
                                >
                                    <option value="">Select a concert</option>
                                    {concerts.map(concert => (
                                        <option
                                            key={concert.id}
                                            value={String(concert.id)}
                                        >
                                            {concert.title || `Concert #${concert.id}`}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    onClick={handleFinishConcert}
                                    disabled={actionLoading || !selectedConcertId}
                                    className="px-5 py-3 rounded-xl bg-[#FBADCC] text-black text-sm font-semibold hover:bg-[#f89fc4] disabled:opacity-40"
                                >
                                    Mark as finished
                                </button>
                            </div>
                        </section>

                        {/* Settlement table */}
                        <section>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                                <div>
                                    <h2 className="text-lg font-semibold">
                                        Settlement records
                                    </h2>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Review each concert's financial breakdown.
                                    </p>
                                </div>

                                <select
                                    value={filter}
                                    onChange={e => setFilter(e.target.value)}
                                    className="px-4 py-2.5 bg-[#272727] border border-[#444] rounded-xl text-sm outline-none focus:border-[#FBADCC]"
                                >
                                    <option value="all">All statuses</option>
                                    <option value="holding">Holding</option>
                                    <option value="waiting_period">Waiting period</option>
                                    <option value="ready_for_review">Ready for review</option>
                                    <option value="approved">Approved</option>
                                    <option value="processing">Processing</option>
                                    <option value="paid">Paid</option>
                                    <option value="disputed">Disputed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>

                            <div className="bg-[#272727] border border-[#333] rounded-2xl overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1150px] text-left">
                                        <thead className="bg-[#1a1a1a] text-xs uppercase tracking-wider text-gray-400">
                                            <tr>
                                                <th className="px-5 py-4">Concert / EO</th>
                                                <th className="px-5 py-4">Gross</th>
                                                <th className="px-5 py-4">Refunds</th>
                                                <th className="px-5 py-4">Eligible</th>
                                                <th className="px-5 py-4">Platform Fee</th>
                                                <th className="px-5 py-4">EO Net</th>
                                                <th className="px-5 py-4">Release Date</th>
                                                <th className="px-5 py-4">Status</th>
                                                <th className="px-5 py-4">Actions</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {loading ? (
                                                <tr>
                                                    <td colSpan="9" className="p-12 text-center text-gray-400">
                                                        Loading settlements...
                                                    </td>
                                                </tr>
                                            ) : settlements.length === 0 ? (
                                                <tr>
                                                    <td colSpan="9" className="p-12 text-center">
                                                        <p className="text-gray-300 font-medium">
                                                            No settlement records found
                                                        </p>
                                                        <p className="text-gray-500 text-sm mt-2">
                                                            Completed concerts will appear here when settlement records are created.
                                                        </p>
                                                    </td>
                                                </tr>
                                            ) : (
                                                settlements.map(item => {
                                                    const id = item.id
                                                    const status = String(item.status || "").toLowerCase()
                                                    const concert = item.concert || {}
                                                    const organizer = item.organizer || item.eo || {}

                                                    return (
                                                        <tr
                                                            key={id}
                                                            className="border-t border-[#333] hover:bg-[#303030]"
                                                        >
                                                            <td className="px-5 py-5">
                                                                <p className="font-semibold text-sm">
                                                                    {concert.title || item.concert_title || `Concert #${item.concert_id || "-"}`}
                                                                </p>
                                                                <p className="text-xs text-gray-400 mt-1">
                                                                    {organizer.name || item.eo_name || "-"}
                                                                </p>
                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    Settlement #{id}
                                                                </p>
                                                            </td>

                                                            <td className="px-5 py-5 text-sm whitespace-nowrap">
                                                                {formatRupiah(item.gross_revenue)}
                                                            </td>

                                                            <td className="px-5 py-5 text-sm whitespace-nowrap text-red-400">
                                                                {formatRupiah(item.refunded_amount)}
                                                            </td>

                                                            <td className="px-5 py-5 text-sm whitespace-nowrap">
                                                                {formatRupiah(item.eligible_revenue ?? item.net_revenue)}
                                                            </td>

                                                            <td className="px-5 py-5 text-sm whitespace-nowrap text-[#FBADCC]">
                                                                {formatRupiah(item.platform_fee_amount)}
                                                            </td>

                                                            <td className="px-5 py-5 text-sm whitespace-nowrap text-green-400 font-semibold">
                                                                {formatRupiah(item.eo_net_amount)}
                                                            </td>

                                                            <td className="px-5 py-5 text-sm whitespace-nowrap text-gray-400">
                                                                {formatDate(item.release_available_at)}
                                                            </td>

                                                            <td className="px-5 py-5">
                                                                <span className={`inline-flex px-3 py-1.5 rounded-full text-xs font-medium capitalize ${statusStyle(status)}`}>
                                                                    {status || "unknown"}
                                                                </span>
                                                            </td>

                                                            <td className="px-5 py-5">
                                                                <div className="flex flex-col gap-2 items-start">
                                                                    <button
                                                                        onClick={() => handleRefresh(id)}
                                                                        disabled={actionLoading || status === "paid"}
                                                                        className="text-xs px-3 py-2 rounded-lg border border-[#555] hover:border-[#FBADCC] disabled:opacity-40"
                                                                    >
                                                                        Refresh
                                                                    </button>

                                                                    {status === "ready_for_review" && (
                                                                        <button
                                                                            onClick={() => handleApprove(id)}
                                                                            disabled={actionLoading}
                                                                            className="text-xs px-3 py-2 rounded-lg bg-purple-500/15 text-purple-300 hover:bg-purple-500/25 disabled:opacity-40"
                                                                        >
                                                                            Approve
                                                                        </button>
                                                                    )}

                                                                    {status === "approved" && (
                                                                        <button
                                                                            onClick={() => handleMarkPaid(id)}
                                                                            disabled={actionLoading}
                                                                            className="text-xs px-3 py-2 rounded-lg bg-green-500/15 text-green-300 hover:bg-green-500/25 disabled:opacity-40"
                                                                        >
                                                                            Record payout
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <p className="text-xs text-gray-500 mt-4">
                                Payout records are internal records in this environment. They do not confirm an actual bank transfer.
                            </p>
                        </section>
                    </div>
                </main>
            </div>
        </AdminGuard>
    )
}
