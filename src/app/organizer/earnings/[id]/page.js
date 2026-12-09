
"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import GuardEO from "@/components/EO/guardEO"
import SidebarEO from "@/components/EO/sidebarEO"
import { organizerApi } from "../../../../../lib/api"

const rupiah = (value) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0)

const formatDate = (value) => {
    if (!value) return "-"
    return new Date(value).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    })
}

const unwrap = (res) => res?.data?.data ?? res?.data ?? res

const statusStyles = {
    held: "text-yellow-400 bg-yellow-400/10",
    pending: "text-yellow-400 bg-yellow-400/10",
    ready: "text-blue-400 bg-blue-400/10",
    approved: "text-purple-400 bg-purple-400/10",
    paid: "text-green-400 bg-green-400/10",
}

const statusLabels = {
    held: "On hold",
    pending: "Pending",
    ready: "Ready for approval",
    approved: "Approved",
    paid: "Paid",
}

function InfoCard({ label, value, description }) {
    return (
        <div className="rounded-xl border border-[#333] bg-[#202020] p-5">
            <p className="text-sm text-gray-400">{label}</p>
            <p className="text-xl font-semibold mt-2">{rupiah(value)}</p>
            {description && (
                <p className="text-xs text-gray-500 mt-2">{description}</p>
            )}
        </div>
    )
}

export default function SettlementDetailPage() {
    const { id } = useParams()
    const router = useRouter()

    const [settlement, setSettlement] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const fetchDetail = useCallback(async () => {
        try {
            setLoading(true)
            setError("")

            const res = await organizerApi.getMySettlementById(id)
            const data = unwrap(res)

            setSettlement(data?.settlement ?? data)
        } catch (err) {
            console.error("Settlement detail error:", err)
            setError(err.message || "Failed to load settlement.")
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => {
        if (id) fetchDetail()
    }, [id, fetchDetail])

    const item = settlement
    const concert = item?.concert || {}

    const gross = Number(item?.gross_revenue || 0)
    const refunds = Number(item?.refunded_amount || 0)
    const eligible = Number(
        item?.eligible_revenue ?? Math.max(gross - refunds, 0)
    )
    const fee = Number(item?.platform_fee || 0)
    const net = Number(item?.eo_net ?? item?.net_payout ?? eligible - fee)

    const status = String(item?.status || "pending").toLowerCase()

    // Optional transaction data, if the API provides it.
    const transactions =
        item?.transactions ||
        item?.orders ||
        item?.orderTickets ||
        []

    return (
        <GuardEO>
            <div className="min-h-screen bg-[#131313] text-white flex">
                <SidebarEO />

                <main className="flex-1 min-w-0 p-6 md:p-8">
                    <button
                        onClick={() => router.push("/organizer/earnings")}
                        className="text-sm text-gray-400 hover:text-white mb-6"
                    >
                        ← Back to Earnings
                    </button>

                    {loading ? (
                        <div className="py-20 text-center text-gray-400">
                            Loading settlement details...
                        </div>
                    ) : error ? (
                        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-300">
                            {error}
                            <button
                                onClick={fetchDetail}
                                className="block mt-3 underline"
                            >
                                Try again
                            </button>
                        </div>
                    ) : !item ? (
                        <div className="py-20 text-center text-gray-400">
                            Settlement not found.
                        </div>
                    ) : (
                        <>
                            {/* Header */}
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-8">
                                <div>
                                    <p className="text-sm text-gray-400 mb-2">
                                        Settlement #{item.id}
                                    </p>
                                    <h1 className="text-2xl md:text-3xl font-bold">
                                        {concert.title ||
                                            concert.name ||
                                            item.concert_title ||
                                            "Concert Settlement"}
                                    </h1>
                                    <p className="text-sm text-gray-400 mt-2">
                                        Review your concert's revenue and payout breakdown.
                                    </p>
                                </div>

                                <span
                                    className={`w-fit px-4 py-2 rounded-full text-sm font-medium ${
                                        statusStyles[status] ||
                                        "bg-gray-500/10 text-gray-300"
                                    }`}
                                >
                                    {statusLabels[status] || status}
                                </span>
                            </div>

                            {/* Main payout */}
                            <div className="rounded-2xl border border-[#444] bg-[#202020] p-6 md:p-8 mb-6">
                                <p className="text-sm text-gray-400">
                                    Your estimated earnings
                                </p>
                                <h2 className="text-3xl md:text-4xl font-bold mt-2">
                                    {rupiah(net)}
                                </h2>
                                <div className="flex flex-wrap gap-x-8 gap-y-3 mt-6 text-sm">
                                    <div>
                                        <p className="text-gray-500">Release date</p>
                                        <p className="mt-1">
                                            {formatDate(
                                                item.release_at ?? item.release_date
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500">Last updated</p>
                                        <p className="mt-1">
                                            {formatDate(item.updatedAt)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Financial summary */}
                            <h2 className="text-lg font-semibold mb-4">
                                Financial breakdown
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                                <InfoCard
                                    label="Gross revenue"
                                    value={gross}
                                    description="Total successful ticket payments"
                                />
                                <InfoCard
                                    label="Refunds"
                                    value={refunds}
                                    description="Successfully refunded amount"
                                />
                                <InfoCard
                                    label="Eligible revenue"
                                    value={eligible}
                                    description="Gross revenue after refunds"
                                />
                                <InfoCard
                                    label="Platform fee"
                                    value={fee}
                                    description="3.5% of eligible revenue"
                                />
                            </div>

                            {/* Calculation */}
                            <div className="rounded-xl border border-[#333] bg-[#202020] p-5 mb-8">
                                <h2 className="font-semibold mb-4">
                                    How your earnings are calculated
                                </h2>

                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <span className="text-gray-400">
                                            Gross revenue
                                        </span>
                                        <span>{rupiah(gross)}</span>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <span className="text-gray-400">
                                            Successful refunds
                                        </span>
                                        <span className="text-red-300">
                                            - {rupiah(refunds)}
                                        </span>
                                    </div>
                                    <div className="border-t border-[#444] pt-3 flex justify-between gap-4">
                                        <span>Eligible revenue</span>
                                        <span>{rupiah(eligible)}</span>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <span className="text-gray-400">
                                            Platform fee (3.5%)
                                        </span>
                                        <span className="text-red-300">
                                            - {rupiah(fee)}
                                        </span>
                                    </div>
                                    <div className="border-t border-[#444] pt-4 flex justify-between gap-4 font-semibold text-base">
                                        <span>Your net earnings</span>
                                        <span className="text-pink-300">
                                            {rupiah(net)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Transactions */}
                            <div className="rounded-xl border border-[#333] bg-[#202020] overflow-hidden">
                                <div className="p-5 border-b border-[#333]">
                                    <h2 className="font-semibold">
                                        Transaction records
                                    </h2>
                                    <p className="text-xs text-gray-400 mt-1">
                                        Ticket orders associated with this settlement.
                                    </p>
                                </div>

                                {transactions.length === 0 ? (
                                    <div className="p-8 text-center text-gray-400 text-sm">
                                        Transaction records are not included in this API response yet.
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-[#292929] text-gray-400">
                                                <tr>
                                                    <th className="p-4">Order ID</th>
                                                    <th className="p-4">Date</th>
                                                    <th className="p-4">Payment method</th>
                                                    <th className="p-4">Amount</th>
                                                    <th className="p-4">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {transactions.map((order) => (
                                                    <tr
                                                        key={order.id}
                                                        className="border-t border-[#333]"
                                                    >
                                                        <td className="p-4">
                                                            {order.order_code ||
                                                                order.order_number ||
                                                                order.id}
                                                        </td>
                                                        <td className="p-4 whitespace-nowrap text-gray-400">
                                                            {formatDate(
                                                                order.createdAt
                                                            )}
                                                        </td>
                                                        <td className="p-4">
                                                            {order.payment_method || "-"}
                                                        </td>
                                                        <td className="p-4 whitespace-nowrap">
                                                            {rupiah(
                                                                order.total_price
                                                            )}
                                                        </td>
                                                        <td className="p-4">
                                                            {order.status || "-"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <p className="text-xs text-gray-500 mt-5">
                                Settlement information is an internal accounting
                                record. A "Paid" status does not independently
                                confirm a bank transfer.
                            </p>
                        </>
                    )}
                </main>
            </div>
        </GuardEO>
    )
}
