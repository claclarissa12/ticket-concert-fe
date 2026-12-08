"use client"

import AdminGuard from "@/components/admin/guardAdmin"
import SidebarAdmin from "@/components/admin/sidebarADM"
import { adminApi } from "../../../../lib/api"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { RefreshCw, Users, CalendarDays, Ticket, UserRoundCog, CheckCircle2, XCircle, ArrowUpRight, Receipt, RotateCcw } from "lucide-react"

const formatNumber = number => Number(number || 0).toLocaleString("id-ID")

const formatRupiah = number => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
}).format(Number(number) || 0)

const tooltipStyle = {
    backgroundColor: "#1a1a1d",
    border: "1px solid #FBADCC",
    borderRadius: 10,
    color: "#fff"
}

export default function SuperAdminDashboard() {
    const [stats, setStats] = useState(null)
    const [loadingGlobal, setLoadingGlobal] = useState(true)
    const [error, setError] = useState("")
    const [concertsList, setConcertsList] = useState([])
    const [selectedConcertId, setSelectedConcertId] = useState("")
    const [concertReport, setConcertReport] = useState(null)
    const [loadingReport, setLoadingReport] = useState(false)

    const fetchDashboard = useCallback(async () => {
        setLoadingGlobal(true)
        setError("")
        try {
            const res = await adminApi.getDashboard()
            const payload = res?.data?.data ?? res?.data ?? res
            if (res?.status === "error") throw new Error(res.message || "Gagal memuat dashboard")
            setStats({
                users: Number(payload.users || 0),
                event_organizers: Number(payload.event_organizers || 0),
                concerts: {
                    draft: Number(payload.concerts?.draft || 0),
                    published: Number(payload.concerts?.published || 0),
                    cancelled: Number(payload.concerts?.cancelled || 0)
                },
                paid_orders: Number(payload.paid_orders || 0),
                revenue: Number(payload.revenue || 0),
                tickets_issued: Number(payload.tickets_issued || 0),
                tickets_checked_in: Number(payload.tickets_checked_in || 0)
            })
        } catch (err) {
            console.error("DASHBOARD ERROR:", err)
            setError(err.response?.data?.message || err.message || "Gagal memuat dashboard")
        } finally {
            setLoadingGlobal(false)
        }
    }, [])

    useEffect(() => {
        const initData = async () => {
            try {
                const res = await adminApi.getConcert()
                const data = res?.data?.data ?? res?.data ?? res
                const items = Array.isArray(data) ? data : data?.rows || data?.items || data?.data || []
                setConcertsList(items)
            } catch (err) {
                console.error("Gagal ambil list konser:", err)
            }
        }
        initData()
        fetchDashboard()
    }, [fetchDashboard])

    const handleSelectConcert = async id => {
        setSelectedConcertId(id)
        if (!id) {
            setConcertReport(null)
            return
        }
        setLoadingReport(true)
        try {
            const res = await adminApi.getConcertReport(id)
            setConcertReport(res?.data?.data ?? res?.data ?? res)
        } catch (err) {
            console.error("Gagal ambil report:", err)
            setConcertReport(null)
        } finally {
            setLoadingReport(false)
        }
    }

    const isGlobal = !selectedConcertId
    const selectedConcert = concertsList.find(c => String(c.id) === selectedConcertId)
    const summary = concertReport?.summary || {}

    const displayUsers = isGlobal ? stats?.users : (summary.paid_orders || 0)
    const displayEO = isGlobal ? stats?.event_organizers : (selectedConcert?.organizer?.name || "-")
    const displayEvents = isGlobal ? stats?.concerts.published + stats?.concerts.cancelled : 1
    const displayPaidOrders = isGlobal ? stats?.paid_orders : (summary.paid_orders || 0)

    const cards = [
        { title: "Total Users", value: formatNumber(displayUsers), description: isGlobal ? "Pengguna terdaftar" : "Pembeli tiket", icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
        { title: "Event Organizer", value: displayEO, description: isGlobal ? "Total penyelenggara" : "Penyelenggara konser", icon: UserRoundCog, color: "text-purple-400", bg: "bg-purple-500/10", isText: !isGlobal },
        { title: "Total Events", value: formatNumber(displayEvents), description: isGlobal ? "Seluruh konser" : "Konser terpilih", icon: CalendarDays, color: "text-[#FBADCC]", bg: "bg-pink-500/10" },
        { title: "Paid Orders", value: formatNumber(displayPaidOrders), description: isGlobal ? "Transaksi berhasil" : "Transaksi di konser ini", icon: Ticket, color: "text-green-400", bg: "bg-green-500/10" }
    ]

    const totalEventsGlobal = stats ? stats.concerts.published + stats.concerts.cancelled : 0
    const concertStats = [
        { label: "Published", value: stats?.concerts.published || 0, color: "bg-green-400", icon: CheckCircle2, textColor: "text-green-400" },
        { label: "Cancelled", value: stats?.concerts.cancelled || 0, color: "bg-red-400", icon: XCircle, textColor: "text-red-400" }
    ]

    const quickActions = [
        { title: "Manage Users", description: "Kelola akun pengguna", href: "/admin/users", icon: Users },
        { title: "Manage Concerts", description: "Pantau seluruh konser", href: "/admin/events", icon: CalendarDays },
        { title: "Manage Orders", description: "Pantau transaksi tiket", href: "/admin/transactions", icon: Receipt }
    ]

    const grossRevenue = Number(summary.gross_revenue || 0)
    const refundedAmount = Number(summary.refunded_amount || 0)
    const netRevenue = Number(summary.net_revenue || 0)
    const ticketsIssued = Number(summary.tickets_issued || 0)
    const checkedIn = Number(summary.checked_in || 0)
    const notCheckedIn = Number(summary.not_checked_in || 0)
    const refundedTickets = Number(summary.refunded_tickets || 0)

    const checkInStats = [
        { label: "Tiket Terjual", value: ticketsIssued, total: ticketsIssued, color: "bg-blue-400", icon: Ticket, textColor: "text-blue-400" },
        { label: "Tiket Check-in", value: checkedIn, total: ticketsIssued, color: "bg-green-400", icon: CheckCircle2, textColor: "text-green-400" }
    ]

    if (refundedTickets > 0) {
        checkInStats.push({
            label: "Tiket Refund",
            value: refundedTickets,
            total: ticketsIssued,
            color: "bg-red-400",
            icon: RotateCcw,
            textColor: "text-red-400"
        })
    }

    const attendance = ticketsIssued ? ((checkedIn / ticketsIssued) * 100).toFixed(1) : "0.0"
    const ticketData = [
        { name: "Check-in", value: checkedIn },
        { name: "Belum", value: notCheckedIn }
    ]

    const globalCheckedIn = stats?.tickets_checked_in || 0
    const globalTicketsIssued = stats?.tickets_issued || 0
    const globalNotCheckedIn = Math.max(0, globalTicketsIssued - globalCheckedIn)
    const globalAttendance = globalTicketsIssued ? ((globalCheckedIn / globalTicketsIssued) * 100).toFixed(1) : "0.0"
    const globalTicketData = [
        { name: "Check-in", value: globalCheckedIn },
        { name: "Belum", value: globalNotCheckedIn }
    ]

    return (
        <AdminGuard>
            <div className="bg-[#131313] min-h-screen flex text-white">
                <SidebarAdmin />
                <main className="flex-1 min-w-0 overflow-x-hidden">
                    <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
                                <p className="text-gray-400 text-sm mt-2">Welcome back, Super Admin!</p>
                            </div>
                            <div className="w-full lg:w-96">
                                <select
                                    value={selectedConcertId}
                                    onChange={e => handleSelectConcert(e.target.value)}
                                    disabled={concertsList.length === 0}
                                    className="w-full px-4 py-3 bg-[#272727] rounded-xl border border-[#333] outline-none focus:border-[#FBADCC] text-sm disabled:opacity-50"
                                >
                                    <option value="">Semua Konser</option>
                                    {concertsList.map(c => (
                                        <option key={c.id} value={String(c.id)}>
                                            {c.title} — {c.organizer?.name || "EO"}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {error && (
                            <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 text-red-400 text-sm border border-red-500/20 flex items-center justify-between gap-3">
                                <span>{error}</span>
                                <button onClick={fetchDashboard} className="underline shrink-0">Coba lagi</button>
                            </div>
                        )}

                        {(loadingGlobal && !stats) || loadingReport ? (
                            <div className="text-center py-24 text-gray-400">
                                <RefreshCw className="animate-spin mx-auto mb-3" size={28} />
                                Memuat data...
                            </div>
                        ) : stats && (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                                    {cards.map(item => {
                                        const Icon = item.icon
                                        return (
                                            <div key={item.title} className="bg-[#272727] rounded-2xl p-5 border border-[#333] hover:border-[#555] transition-colors">
                                                <div className="flex justify-between items-start">
                                                    <div className="min-w-0 pr-2">
                                                        <p className="text-sm text-gray-400">{item.title}</p>
                                                        <h2 className={`mt-3 font-bold ${item.isText ? "text-sm truncate" : "text-2xl"}`}>{item.value}</h2>
                                                    </div>
                                                    <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${item.bg}`}>
                                                        <Icon className={item.color} size={22} />
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-4">{item.description}</p>
                                            </div>
                                        )
                                    })}
                                </div>

                                {!isGlobal && concertReport && (
                                    <>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
                                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                                <p className="text-xs text-gray-400 mb-1">Gross Revenue</p>
                                                <h3 className="text-xl font-bold text-white">{formatRupiah(grossRevenue)}</h3>
                                            </div>
                                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                                <p className="text-xs text-gray-400 mb-1">Refunded</p>
                                                <h3 className="text-xl font-bold text-red-400">{formatRupiah(refundedAmount)}</h3>
                                            </div>
                                            <div className="bg-[#272727] rounded-xl p-4 border border-[#333]">
                                                <p className="text-xs text-gray-400 mb-1">Net Revenue</p>
                                                <h3 className="text-xl font-bold text-green-400">{formatRupiah(netRevenue)}</h3>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                                            <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                                <div className="flex justify-between items-center mb-6">
                                                    <div>
                                                        <h2 className="text-lg font-semibold">Ticket Check-in</h2>
                                                        <p className="text-xs text-gray-400 mt-1">Statistik penggunaan tiket</p>
                                                    </div>
                                                    <Ticket className="text-[#FBADCC]" size={21} />
                                                </div>
                                                <div className="space-y-6">
                                                    {checkInStats.map(item => {
                                                        const Icon = item.icon
                                                        const percentage = item.total ? (item.value / item.total) * 100 : 0
                                                        return (
                                                            <div key={item.label}>
                                                                <div className="flex justify-between items-center text-sm mb-2">
                                                                    <div className="flex items-center gap-2 text-gray-300">
                                                                        <Icon size={16} className={item.textColor} />
                                                                        {item.label}
                                                                    </div>
                                                                    <span className="font-semibold">{formatNumber(item.value)}</span>
                                                                </div>
                                                                <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                                                                    <div className={`h-full ${item.color} rounded-full transition-all`} style={{ width: `${percentage}%` }} />
                                                                </div>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                                <div className="mt-7 pt-5 border-t border-[#3a3a3a] flex justify-between items-center">
                                                    <span className="text-sm text-gray-400">Total Kuota Terjual</span>
                                                    <span className="text-xl font-bold">{formatNumber(ticketsIssued)}</span>
                                                </div>
                                            </div>

                                            <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                                <div className="flex justify-between items-center mb-6">
                                                    <div>
                                                        <h2 className="text-lg font-semibold">Attendance Rate</h2>
                                                        <p className="text-xs text-gray-400 mt-1">Check-in vs not checked-in</p>
                                                    </div>
                                                    <Users className="text-[#FBADCC]" size={21} />
                                                </div>
                                                <div className="relative h-[200px]">
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <PieChart>
                                                            <Pie data={ticketData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={80} stroke="none">
                                                                <Cell fill="#FBADCC" />
                                                                <Cell fill="#51404a" />
                                                            </Pie>
                                                            <Tooltip contentStyle={tooltipStyle} />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                                        <span className="text-3xl font-bold text-[#FBADCC]">{attendance}%</span>
                                                    </div>
                                                </div>
                                                <div className="flex justify-center gap-6 text-sm mt-4">
                                                    <p className="text-gray-400">Hadir: <span className="text-white font-semibold">{formatNumber(checkedIn)}</span></p>
                                                    <p className="text-gray-400">Belum: <span className="text-white font-semibold">{formatNumber(notCheckedIn)}</span></p>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {isGlobal && (
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                                        <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                            <div className="flex justify-between items-center mb-6">
                                                <div>
                                                    <h2 className="text-lg font-semibold">Global Concert Statistics</h2>
                                                    <p className="text-xs text-gray-400 mt-1">Distribusi status seluruh konser</p>
                                                </div>
                                                <CalendarDays className="text-[#FBADCC]" size={21} />
                                            </div>
                                            <div className="space-y-6">
                                                {concertStats.map(item => {
                                                    const Icon = item.icon
                                                    const percentage = totalEventsGlobal ? item.value / totalEventsGlobal * 100 : 0
                                                    return (
                                                        <div key={item.label}>
                                                            <div className="flex justify-between items-center text-sm mb-2">
                                                                <div className="flex items-center gap-2 text-gray-300">
                                                                    <Icon size={16} className={item.textColor} />
                                                                    {item.label}
                                                                </div>
                                                                <span className="font-semibold">{formatNumber(item.value)}</span>
                                                            </div>
                                                            <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                                                                <div className={`h-full ${item.color} rounded-full transition-all`} style={{ width: `${percentage}%` }} />
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>

                                        <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                            <div className="flex justify-between items-center mb-6">
                                                <div>
                                                    <h2 className="text-lg font-semibold">Total Ticket Check-in</h2>
                                                    <p className="text-xs text-gray-400 mt-1">Statistik penggunaan tiket seluruh platform</p>
                                                </div>
                                                <Ticket className="text-[#FBADCC]" size={21} />
                                            </div>
                                            <div className="relative h-[200px]">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie data={globalTicketData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={80} stroke="none">
                                                            <Cell fill="#FBADCC" />
                                                            <Cell fill="#51404a" />
                                                        </Pie>
                                                        <Tooltip contentStyle={tooltipStyle} />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                                    <span className="text-3xl font-bold text-[#FBADCC]">{globalAttendance}%</span>
                                                </div>
                                            </div>
                                            <div className="flex justify-center gap-6 text-sm mt-4">
                                                <p className="text-gray-400">Hadir: <span className="text-white font-semibold">{formatNumber(globalCheckedIn)}</span></p>
                                                <p className="text-gray-400">Belum: <span className="text-white font-semibold">{formatNumber(globalNotCheckedIn)}</span></p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {!isGlobal && concertReport && concertReport.tiers && (
                                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
                                        <div className="bg-[#272727] rounded-2xl border border-[#333] p-6 xl:col-span-2">
                                            <h2 className="text-lg font-semibold mb-4">Rincian Per Kategori Tiket</h2>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-sm">
                                                    <thead className="bg-[#1a1a1a] text-gray-400 text-xs uppercase">
                                                        <tr>
                                                            <th className="px-4 py-3 rounded-tl-lg">Kategori</th>
                                                            <th className="px-4 py-3 text-right">Harga</th>
                                                            <th className="px-4 py-3 text-center">Kuota</th>
                                                            <th className="px-4 py-3 text-center">Terjual</th>
                                                            <th className="px-4 py-3 text-center">Check-in</th>
                                                            <th className="px-4 py-3 text-center text-red-400">Refund</th>
                                                            <th className="px-4 py-3 text-right rounded-tr-lg">Pendapatan</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#333]">
                                                        {concertReport.tiers.map((tier, index) => (
                                                            <tr key={index} className="hover:bg-[#222]">
                                                                <td className="px-4 py-3 font-medium">{tier.name}</td>
                                                                <td className="px-4 py-3 text-right">{formatRupiah(tier.price)}</td>
                                                                <td className="px-4 py-3 text-center">{formatNumber(tier.quota)}</td>
                                                                <td className="px-4 py-3 text-center">{formatNumber(tier.tickets_issued)}</td>
                                                                <td className="px-4 py-3 text-center text-green-400">{formatNumber(tier.checked_in)}</td>
                                                                <td className="px-4 py-3 text-center text-red-400">{formatNumber(tier.refunded)}</td>
                                                                <td className="px-4 py-3 text-right font-semibold text-[#FBADCC]">{formatRupiah(tier.revenue)}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        <div className="bg-[#272727] rounded-2xl border border-[#333] p-6">
                                            <h2 className="text-lg font-semibold mb-4">Status Refund & Pending</h2>
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center bg-[#1a1a1a] p-3 rounded-lg">
                                                    <span className="text-sm text-gray-300">Tiket Pending Refund</span>
                                                    <span className="font-bold text-yellow-400">{formatNumber(concertReport.summary?.refund_pending_tickets || 0)} Tiket</span>
                                                </div>
                                                {Object.entries(concertReport.refunds || {}).map(([status, data], index) => {
                                                    if (status === 'succeeded') return null;
                                                    return (
                                                        <div key={index} className="flex justify-between items-center border-b border-[#333] pb-2">
                                                            <span className="text-sm text-gray-400 capitalize">{status}</span>
                                                            <span className="text-sm text-white">
                                                                {formatNumber(data.count)} Tiket <span className="text-gray-500">({formatRupiah(data.amount)})</span>
                                                            </span>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333] mb-6">
                                    <div className="flex justify-between items-center mb-5">
                                        <div>
                                            <h2 className="text-lg font-semibold">Quick Actions</h2>
                                            <p className="text-xs text-gray-400 mt-1">Akses cepat pengelolaan platform</p>
                                        </div>
                                        <ArrowUpRight className="text-gray-400" size={20} />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                        {quickActions.map(item => {
                                            const Icon = item.icon
                                            return (
                                                <Link key={item.title} href={item.href} className="bg-[#1a1a1a] border border-[#333] rounded-xl p-4 hover:border-[#FBADCC] hover:bg-[#222] transition-all group">
                                                    <div className="flex justify-between items-center">
                                                        <Icon size={21} className="text-[#FBADCC]" />
                                                        <ArrowUpRight size={17} className="text-gray-500 group-hover:text-[#FBADCC] transition-colors" />
                                                    </div>
                                                    <p className="font-semibold mt-4 text-sm">{item.title}</p>
                                                    <p className="text-xs text-gray-400 mt-1">{item.description}</p>
                                                </Link>
                                            )
                                        })}
                                    </div>
                                </div>

                                <div className="text-center text-xs text-gray-500 py-3">
                                    Concert Management System • Super Admin Dashboard
                                </div>
                            </>
                        )}
                    </div>
                </main>
            </div>
        </AdminGuard>
    )
}