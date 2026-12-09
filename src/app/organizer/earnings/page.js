
"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { organizerApi } from "../../../../lib/api"
import GuardEO from "@/components/EO/guardEO"
import SidebarEO from "@/components/EO/sidebarEO"

const rupiah = (value) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0)

const dateFormat = (value) => {
    if (!value) return "-"
    return new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
}

const unwrap = (res) => res?.data?.data ?? res?.data ?? res

const getItems = (res) => {
    const data = unwrap(res)
    if (Array.isArray(data)) return data
    return data?.items ?? data?.rows ?? data?.settlements ?? []
}

const statusLabel = {
    holding: "On hold",
    waiting_period: "Waiting period",
    ready_for_review: "Ready for review",
    approved: "Approved",
    processing: "Processing",
    paid: "Paid",
    disputed: "Under review",
    cancelled: "Cancelled",
}

const statusColor = {
    holding: "text-yellow-400 bg-yellow-400/10",
    waiting_period: "text-yellow-400 bg-yellow-400/10",
    ready_for_review: "text-blue-400 bg-blue-400/10",
    approved: "text-purple-400 bg-purple-400/10",
    processing: "text-orange-400 bg-orange-400/10",
    paid: "text-green-400 bg-green-400/10",
    disputed: "text-red-400 bg-red-400/10",
    cancelled: "text-gray-400 bg-gray-400/10",
}

export default function OrganizerEarningsPage() {
    const [settlements, setSettlements] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const fetchEarnings = useCallback(async () => {
        try {
            setLoading(true)
            setError("")

            const res = await organizerApi.getMySettlements()
            console.log("EO SETTLEMENT RESPONSE:", res);
            console.log("FIRST SETTLEMENT:", getItems(res)?.[0]);

            setSettlements(getItems(res))
        } catch (err) {
            console.error("Failed to fetch earnings:", err)
            setError(err.message || "Failed to load earnings.")
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchEarnings()
    }, [fetchEarnings])

    const totals = settlements.reduce(
        (acc, item) => {
            acc.gross += Number(item.gross_revenue || 0)
            acc.refunds += Number(item.refunded_amount || 0)
            acc.fees += Number(item.platform_fee_amount || 0)
            acc.net += Number(item.eo_net_amount || 0)
            return acc
        },
        { gross: 0, refunds: 0, fees: 0, net: 0 }
    )

    return (
        <GuardEO>
            <div className="min-h-screen bg-[#131313] text-white flex">
                <SidebarEO />

                <main className="flex-1 min-w-0 p-6 md:p-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                        <div>
                            <h1 className="text-2xl font-bold">Earnings</h1>
                            <p className="text-sm text-gray-400 mt-1">
                                Track your concert revenue and settlement status.
                            </p>
                        </div>

                        <button
                            onClick={fetchEarnings}
                            disabled={loading}
                            className="px-4 py-2 rounded-lg border border-[#444] hover:bg-[#272727] disabled:opacity-50"
                        >
                            {loading ? "Loading..." : "Refresh"}
                        </button>
                    </div>

                    {error && (
                        <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
                        {[
                            ["Gross revenue", totals.gross],
                            ["Refunds", totals.refunds],
                            ["Platform fee", totals.fees],
                            ["Estimated net earnings", totals.net],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="rounded-xl border border-[#333] bg-[#202020] p-5"
                            >
                                <p className="text-sm text-gray-400">{label}</p>
                                <p className="text-xl font-semibold mt-2">
                                    {rupiah(value)}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="rounded-xl border border-[#333] bg-[#202020] overflow-hidden">
                        <div className="p-5 border-b border-[#333]">
                            <h2 className="font-semibold">Concert settlements</h2>
                            <p className="text-xs text-gray-400 mt-1">
                                Platform fee: 3.5% of eligible revenue after successful refunds.
                            </p>
                        </div>

                        {loading ? (
                            <div className="p-10 text-center text-gray-400">
                                Loading earnings...
                            </div>
                        ) : settlements.length === 0 ? (
                            <div className="p-10 text-center text-gray-400">
                                No settlement records found yet.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-[#292929] text-gray-400">
                                        <tr>
                                            <th className="p-4">Concert</th>
                                            <th className="p-4">Gross</th>
                                            <th className="p-4">Refunds</th>
                                            <th className="p-4">Eligible revenue</th>
                                            <th className="p-4">Platform fee</th>
                                            <th className="p-4">Your earnings</th>
                                            <th className="p-4">Release date</th>
                                            <th className="p-4">Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {settlements.map((item) => {
                                            const status = String(item.status || "pending").toLowerCase()
                                            const concert =
                                                item.concert?.title ||
                                                item.concert?.name ||
                                                item.concert_title ||
                                                "Untitled concert"

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="border-t border-[#333] hover:bg-white/[0.02]"
                                                >
                                                    <td className="p-4 font-medium">
                                                        <Link
                                                            href={`/organizer/earnings/${item.id}`}
                                                            className="text-pink-300 hover:text-pink-200 hover:underline"
                                                        >
                                                            {concert}
                                                        </Link>
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap">
                                                        {rupiah(item.gross_revenue)}
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap text-red-300">
                                                        {rupiah(item.refunded_amount)}
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap">
                                                        {rupiah(item.eligible_revenue)}
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap text-pink-300">
                                                        {rupiah(item.platform_fee_amount)}
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap font-semibold text-green-400">
                                                        {rupiah(item.eo_net_amount)}
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap text-gray-400">
                                                        {dateFormat(item.release_available_at)}
                                                    </td>
                                                    <td className="p-4 whitespace-nowrap">
                                                        <span className={`px-2.5 py-1 rounded-full text-xs ${statusColor[status] || "text-gray-300 bg-gray-500/10"}`}>
                                                            {statusLabel[status] || status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <p className="text-xs text-gray-500 mt-4">
                        Earnings shown here are internal settlement records. A "Paid" status
                        does not itself confirm a bank transfer.
                    </p>
                </main>
            </div>
        </GuardEO>
    )
}
