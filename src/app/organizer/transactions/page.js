
"use client"

import { useCallback, useEffect, useState } from "react"
import EoGuard from "@/components/EO/guardEO"
import OrganizerSidebar from "@/components/EO/sidebarEO"
import { organizerApi, apiFetch } from "../../../../lib/api"
import BackButton from "@/components/cards/back"

export default function TransactionsPage() {

    // refund state
    const [refundOrder, setRefundOrder] = useState(null)
    const [refundTickets, setRefundTickets] = useState([])
    const [selectedTicketIds, setSelectedTicketIds] = useState([])
    const [refundReason, setRefundReason] = useState("")
    const [refundSaving, setRefundSaving] = useState(false)
    const [message, setMessage] = useState("")

    const [orders, setOrders] = useState([])
    const [concerts, setConcerts] = useState([])
    const [selectedConcertId, setSelectedConcertId] = useState("")
    const [loading, setLoading] = useState(false)
    const [concertLoading, setConcertLoading] = useState(true)
    const [error, setError] = useState("")
    const [status, setStatus] = useState("")
    const [page, setPage] = useState(1)
    const [pagination, setPagination] = useState({ total: 0, totalPages: 1 })

    const limit = 10

    useEffect(() => {
        const fetchConcerts = async () => {
            try {
                const res = await organizerApi.getMyConcert()
                const data = res?.data?.data ?? res?.data ?? []
                const items = Array.isArray(data) ? data : data.items || data.rows || []
                setConcerts(items)
                if (items.length) setSelectedConcertId(String(items[0].id))
            } catch (err) {
                setError(err.message || "Gagal mengambil daftar konser")
            } finally {
                setConcertLoading(false)
            }
        }
        fetchConcerts()
    }, [])

    const openRefundPanel = async (order) => {
    try {
        setError("")
        const res = await apiFetch(
            `/eo/orders/${order.id}/refundable-tickets`
        )

        setRefundOrder(order)
        setRefundTickets(res.data || [])
        setSelectedTicketIds([])
        setRefundReason("")
    } catch (err) {
        setError(err.message)
    }
}

const submitOrganizerRefund = async () => {
    if (!refundOrder || selectedTicketIds.length === 0) {
        setError("Select at least one ticket.")
        return
    }

    if (!refundReason.trim()) {
        setError("Refund reason is required.")
        return
    }

    try {
        setRefundSaving(true)
        setError("")

        await apiFetch(`/eo/orders/${refundOrder.id}/refund`, {
            method: "POST",
            body: JSON.stringify({
                ticket_ids: selectedTicketIds,
                reason: refundReason
            })
        })

        setRefundOrder(null)
        setRefundTickets([])
        setSelectedTicketIds([])
        setRefundReason("")
        setMessage("Refund request sent to Midtrans.")

        await fetchOrders()
    } catch (err) {
        setError(err.message)
    } finally {
        setRefundSaving(false)
    }
}

    const fetchOrders = useCallback(async () => {
        if (!selectedConcertId) return
        try {
            setLoading(true)
            setError("")
            const res = await organizerApi.getConcertOrder(selectedConcertId, { page, limit, status })
            const data = res?.data?.data ?? res?.data ?? {}
            setOrders(data.items || [])
            setPagination({
                total: Number(data.pagination?.total || 0),
                totalPages: Number(data.pagination?.total_pages || 1)
            })
        } catch (err) {
            setError(err.message || "Gagal mengambil transaksi")
            setOrders([])
        } finally {
            setLoading(false)
        }
    }, [selectedConcertId, page, status])

    useEffect(() => {
        fetchOrders()
    }, [fetchOrders])

    const formatRupiah = (value) => new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(Number(value || 0))

    const formatDate = (value) => value ? new Date(value).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }) : "-"

    const getTicketCount = (order) => (order.details || []).reduce(
        (total, detail) => total + Number(detail.quantity || 0), 0
    )

    const totalPaid = orders.filter(order => order.status === "paid").length
    const totalPending = orders.filter(order => order.status === "pending").length
    const revenue = orders.filter(order => order.status === "paid").reduce(
        (total, order) => total + Number(order.total_price || 0), 0
    )

    const getStatusStyle = (value) => {
        switch (value) {
            case "paid": return "bg-green-500/20 text-green-400"
            case "pending": return "bg-yellow-500/20 text-yellow-400"
            case "cancelled":
            case "failed": return "bg-red-500/20 text-red-400"
            case "expired": return "bg-gray-500/20 text-gray-400"
            default: return "bg-gray-500/20 text-gray-400"
        }
    }

    const changeConcert = (value) => {
        setSelectedConcertId(value)
        setPage(1)
        setStatus("")
    }

    return (
        <EoGuard>
            <div className="bg-[#131313] min-h-screen flex text-white">
                <OrganizerSidebar />
                <div className="flex-1 overflow-x-hidden">
                    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
                        <BackButton className="mb-5" />

                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Transactions</h1>
                                <p className="text-gray-400 text-sm mt-1">Manage payment transactions for your event</p>
                            </div>

                            <div className="">
                                <label className="block text-sm text-gray-400 mb-2">Select Concert</label>
                                <select value={selectedConcertId} onChange={(e) => changeConcert(e.target.value)} disabled={concertLoading || concerts.length === 0} className="w-full sm:w-96 px-4 py-3 bg-[#272727] rounded-xl border border-[#333] outline-none focus:border-[#FBADCC] text-sm disabled:opacity-50">
                                    {concertLoading ? (
                                        <option value="">Loading concerts...</option>
                                    ) : concerts.length === 0 ? (
                                        <option value="">No concerts found</option>
                                    ) : (
                                        concerts.map(concert => <option key={concert.id} value={String(concert.id)}>{concert.title}</option>)
                                    )}
                                </select>
                            </div>
                        </div>


                        {error && <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-sm">{error}</div>}

                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                <p className="text-sm text-gray-400">Total Transactions</p>
                                <p className="text-2xl font-bold">{loading ? "..." : pagination.total}</p>
                            </div>
                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                <p className="text-sm text-gray-400">Revenue (Current Page)</p>
                                <p className="text-xl font-bold text-[#FBADCC]">{loading ? "..." : formatRupiah(revenue)}</p>
                            </div>
                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                <p className="text-sm text-gray-400">Successful (Current Page)</p>
                                <p className="text-2xl font-bold text-green-400">{loading ? "..." : totalPaid}</p>
                            </div>
                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                <p className="text-sm text-gray-400">Pending (Current Page)</p>
                                <p className="text-2xl font-bold text-yellow-400">{loading ? "..." : totalPending}</p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3 mb-6">
                            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="px-4 py-2.5 bg-[#272727] rounded-xl border border-[#333] outline-none focus:border-[#FBADCC] text-sm">
                                <option value="">All Status</option>
                                <option value="paid">Paid</option>
                                <option value="pending">Pending</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="expired">Expired</option>
                            </select>
                        </div>

                        <div className="bg-[#272727] rounded-2xl overflow-hidden border border-[#333]">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] text-left">
                                    <thead className="bg-[#1a1a1a] text-xs uppercase tracking-wider text-gray-400">
                                        <tr>
                                            <th className="px-5 py-4">Order ID</th>
                                            <th className="px-5 py-4">Buyer</th>
                                            <th className="px-5 py-4">Ticket Details</th>
                                            <th className="px-5 py-4">Amount</th>
                                            <th className="px-5 py-4 text-center">Status</th>
                                            <th className="px-5 py-4 text-right">Date</th>
                                            <th className="px-5 py-4">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? (
                                            <tr><td colSpan="6" className="p-12 text-center text-gray-400">Loading transactions...</td></tr>
                                        ) : orders.length === 0 ? (
                                            <tr><td colSpan="6" className="p-12 text-center text-gray-400">No transactions found</td></tr>
                                        ) : (
                                            orders.map(order => (
                                                <tr key={order.id} className="border-t border-[#333] hover:bg-[#303030] transition-colors">
                                                    <td className="px-5 py-5">
                                                        <p className="text-sm font-semibold text-[#FBADCC]">#{order.id}</p>
                                                    </td>
                                                    <td className="px-5 py-5">
                                                        <p className="text-sm font-medium">{order.user?.name || "-"}</p>
                                                        <p className="text-xs text-gray-400 mt-1">{order.user?.email || "-"}</p>
                                                        <p className="text-xs text-gray-500 mt-1">{order.user?.phone || "-"}</p>
                                                    </td>
                                                    <td className="px-5 py-5">
                                                        <p className="text-sm font-semibold">{getTicketCount(order)} Tickets</p>
                                                        <div className="mt-2 space-y-1">
                                                            {(order.details || []).map((detail, index) => (
                                                                <p key={detail.id || index} className="text-xs text-gray-400">
                                                                    {detail.tier?.name || "Ticket"} × {detail.quantity || 0}
                                                                </p>
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-5">
                                                        <p className="text-sm font-bold text-[#FBADCC]">{formatRupiah(order.total_price)}</p>
                                                    </td>
                                                    <td className="px-5 py-5 text-center">
                                                        <span className={`inline-flex text-xs font-medium px-3 py-1.5 rounded-full capitalize whitespace-nowrap ${getStatusStyle(order.status)}`}>
                                                            {order.status || "-"}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-5 text-right">
                                                        <p className="text-sm text-gray-300">{formatDate(order.created_at)}</p>
                                                    </td> 
                                                    <td>

                                                    {order.status === "paid" && (
                                                        <button
                                                        onClick={() => openRefundPanel(order)}
                                                        className="text-xs px-3 py-2 rounded-lg border border-[#FBADCC]/40 text-[#FBADCC]"
                                                        >
                                                            Refund Tickets
                                                        </button>
                                                    )}
                                                   </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                                {refundOrder && (
                                    <div className="mt-6 bg-[#1a1a1a] border border-[#333] rounded-2xl p-5">
                                        <h2 className="font-semibold">
                                            Refund Order #{refundOrder.id}
                                        </h2>

                                        <p className="text-xs text-gray-400 mt-1">
                                            Select the tickets the organizer wants to refund.
                                        </p>

                                        <div className="space-y-3 mt-5">
                                            {refundTickets.map(ticket => (
                                                <label
                                                    key={ticket.id}
                                                    className="flex items-center justify-between gap-3 p-3 bg-[#272727] rounded-xl"
                                                >
                                                    <span className="flex items-center gap-3 text-sm">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedTicketIds.includes(ticket.id)}
                                                            onChange={() => setSelectedTicketIds(current =>
                                                                current.includes(ticket.id)
                                                                    ? current.filter(id => id !== ticket.id)
                                                                    : [...current, ticket.id]
                                                            )}
                                                        />
                                                        {ticket.tier_name} · Ticket #{ticket.id}
                                                    </span>

                                                    <span className="text-sm text-[#FBADCC]">
                                                        {formatRupiah(ticket.price)}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>

                                        <textarea
                                            value={refundReason}
                                            onChange={e => setRefundReason(e.target.value)}
                                            placeholder="Refund reason..."
                                            rows={3}
                                            className="w-full mt-4 bg-[#272727] border border-[#444] rounded-xl p-3 text-sm"
                                        />

                                        <div className="flex gap-3 mt-4">
                                            <button
                                                onClick={submitOrganizerRefund}
                                                disabled={refundSaving || selectedTicketIds.length === 0}
                                                className="bg-[#FBADCC] text-black rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-40"
                                            >
                                                {refundSaving ? "Processing..." : "Send Refund"}
                                            </button>

                                            <button
                                                onClick={() => setRefundOrder(null)}
                                                className="border border-[#444] rounded-xl px-4 py-3 text-sm"
                                            >
                                                Close
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                            <p className="text-sm text-gray-400">
                                Showing {orders.length} of {pagination.total} transactions
                            </p>
                            <div className="flex items-center gap-2">
                                <button onClick={() => setPage(page - 1)} disabled={page === 1 || loading} className="px-4 py-2 bg-[#272727] rounded-xl text-sm border border-[#333] disabled:opacity-40">
                                    Previous
                                </button>
                                <span className="px-4 py-2 bg-[#FBADCC] rounded-xl text-sm font-semibold text-black">{page}</span>
                                <button onClick={() => setPage(page + 1)} disabled={page >= pagination.totalPages || loading} className="px-4 py-2 bg-[#272727] rounded-xl text-sm border border-[#333] disabled:opacity-40">
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </EoGuard>
    )
}
