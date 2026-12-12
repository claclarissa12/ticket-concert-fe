"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import AdminGuard from "@/components/admin/guardAdmin"
import { adminApi, assetUrl } from "../../../../../lib/api"
import SidebarAdmin from "@/components/admin/sidebarADM"

export default function DetailEvent() {
    const params = useParams()
    const id = params.id

    const [concert, setConcert] = useState(null)
    const [ticketTiers, setTicketTiers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [activeTab, setActiveTab] = useState("all")
    const [deletingId, setDeletingId] = useState(null)

    const [showResolutionForm, setShowResolutionForm] = useState(false);
    const [submittingResolution, setSubmittingResolution] = useState(false);
    const [resolutionError, setResolutionError] = useState("");
    const [resolutionSuccess, setResolutionSuccess] = useState("");

    const [incidentForm, setIncidentForm] = useState({
        reason_type: "force_majeure",
        reason: "",
        resolution: "cancelled",
        refund_mode: "full",
        refund_percentage: 100,
        new_date: "",
    });


    const fetchDetail = useCallback(async () => {
        if (!id) return
        setLoading(true)
        setError("")
        try {
            const res = await adminApi.getConcertById(id)
            const data = res.data || {}

            setConcert(data)
            setTicketTiers(data.TicketTiers || data.ticketTiers || data.tiers || [])   // 👈 ini
        } catch (err) {
            console.error("ERROR:", err)
            setError(err.message || "Gagal memuat data")
        } finally {
            setLoading(false)
        }
    }, [id])

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Apakah kamu yakin ingin menghapus konser ini? Tindakan ini tidak dapat dibatalkan."
        )

        if (!confirmed) return

        try {
            setDeletingId(id)

            const result = await adminApi.removeConcert(id)

            alert(result.message || "Konser berhasil dihapus")

            await fetchConcerts()

        } catch (err) {
            console.error("DELETE CONCERT ERROR:", err)
            alert(err.message || "Gagal menghapus konser")
        } finally {
            setDeletingId(null)
        }
    }

    const handleResolveConcert = async (e) => {
    e.preventDefault();

    setResolutionError("");
    setResolutionSuccess("");

    const {
        reason_type,
        reason,
        resolution,
        refund_mode,
        refund_percentage,
        new_date,
    } = incidentForm;

    if (!reason.trim()) {
        setResolutionError("Please provide a reason.");
        return;
    }

    if (
        resolution === "rescheduled" &&
        (!new_date || new Date(new_date) <= new Date())
    ) {
        setResolutionError("Please select a valid future date.");
        return;
    }

    const payload = {
        reason_type,
        reason: reason.trim(),
        resolution,
        ...(resolution === "cancelled" && {
            refund_mode,
            ...(refund_mode === "partial" && {
                refund_percentage: Number(refund_percentage),
            }),
        }),
        ...(resolution === "rescheduled" && {
            new_date: new Date(new_date).toISOString(),
        }),
    };

    try {
        setSubmittingResolution(true);

        const res = await adminApi.resolveConcertIncident(id, payload);

        setResolutionSuccess(
            res.message || "Concert resolution submitted successfully."
        );

        setShowResolutionForm(false);
        await fetchDetail();
    } catch (err) {
        console.error("RESOLVE CONCERT ERROR:", err);
        setResolutionError(err.message || "Failed to resolve concert.");
    } finally {
        setSubmittingResolution(false);
    }
};

    useEffect(() => {
        fetchDetail()
    }, [fetchDetail])

    if (loading) return (
        <AdminGuard>
            <div className="bg-[#131313] min-h-screen flex text-white">
                <SidebarAdmin />
                <div className="flex-1 flex items-center justify-center">
                    <p className="text-gray-400">Loading...</p>
                </div>
            </div>
        </AdminGuard>
    )

    if (error) return (
        <AdminGuard>
            <div className="bg-[#131313] min-h-screen flex text-white">
                <SidebarAdmin />
                <div className="flex-1 flex items-center justify-center">
                    <p className="text-red-400">{error}</p>
                </div>
            </div>
        </AdminGuard>
    )

    if (!concert) return (
        <AdminGuard>
            <div className="bg-[#131313] min-h-screen flex text-white">
                <SidebarAdmin />
                <div className="flex-1 flex items-center justify-center">
                    <p className="text-gray-400">Concert not found</p>
                </div>
            </div>
        </AdminGuard>
    )



    const totalQuota = ticketTiers.reduce((s, t) => s + (Number(t.quota) || 0), 0)
    const totalSold = ticketTiers.reduce((s, t) => s + (Number(t.sold) || 0), 0)
    const totalAvailable = totalQuota - totalSold

    return (
        <AdminGuard>
            <div className="bg-[#131313] min-h-screen flex text-white">
                <SidebarAdmin />
                <div className="flex-1 overflow-x-hidden">
                    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                            <div>
                                <div className="flex items-center gap-3">
                                    <Link href="/admin/events" className="text-gray-400 hover:text-white transition-colors">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                                        </svg>
                                    </Link>
                                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                                        Event Details & Manage Tickets
                                    </h1>
                                </div>
                                <p className="text-gray-400 text-sm mt-1">
                                    {concert.title} - Complete event information & ticket tiers
                                </p>
                            </div>

                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            <div className="lg:col-span-2 space-y-6">

                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                    <div className="flex items-start gap-6">
                                        <img src={concert.banner_url} alt={concert.title} className="w-48 h-32 rounded-xl object-cover" />
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h2 className="text-2xl font-bold">{concert.title}</h2>
                                                <span className="text-xs px-3 py-1 rounded-full bg-green-500/20 text-green-400">Active</span>
                                            </div>
                                            <div className="space-y-1 text-sm text-gray-400">
                                                <p className="flex gap-2">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" color="#FBADCC"
                                                        fill="currentColor" viewBox="0 0 24 24" >
                                                        <path d="M19 4h-2V2h-2v2H9V2H7v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2M5 20V8h14V6v14z"></path><path d="M7 11h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zm-8 4h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"></path>
                                                    </svg>
                                                    {new Date(concert.date).toLocaleDateString("id-ID", {
                                                        day: "2-digit",
                                                        month: "long",
                                                        year: "numeric"
                                                    })}                                                    </p>
                                                <p className="flex gap-2">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" color="#FBADCC"
                                                        fill="currentColor" viewBox="0 0 24 24" >
                                                        <path d="M16 10c0-2.21-1.79-4-4-4s-4 1.79-4 4 1.79 4 4 4 4-1.79 4-4m-6 0c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2"></path><path d="M11.42 21.81c.17.12.38.19.58.19s.41-.06.58-.19c.3-.22 7.45-5.37 7.42-11.82 0-4.41-3.59-8-8-8s-8 3.59-8 8c-.03 6.44 7.12 11.6 7.42 11.82M12 4c3.31 0 6 2.69 6 6 .02 4.44-4.39 8.43-6 9.74-1.61-1.31-6.02-5.29-6-9.74 0-3.31 2.69-6 6-6"></path>
                                                    </svg>
                                                    {concert.venue}, {concert.location}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                    <h2 className="text-lg font-semibold text-white mb-4">
                                        Description
                                    </h2>

                                    <div className="rounded-xl border border-white/10 bg-[#222] p-5">
                                        <p className="text-sm leading-7 text-gray-400 whitespace-pre-line">
                                            {concert.description || "No description available."}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-lg font-semibold">Stage Layout</h2>
                                        <span className="text-xs px-3 py-1 rounded-full bg-[#FBADCC]/20 text-[#FBADCC]">
                                            Venue Design
                                        </span>
                                    </div>

                                    {concert.layout_url ? (
                                        <img
                                            src={assetUrl(concert.layout_url)}
                                            alt="Stage Layout"
                                            className="w-full max-h-[500px] object-contain rounded-xl border border-[#383838] bg-[#1a1a1a]"
                                        />
                                    ) : (
                                        <p className="text-gray-400 text-sm">Stage layout belum tersedia.</p>
                                    )}
                                </div>



                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                    <h2 className="text-lg font-semibold mb-4">Venue Location</h2>

                                    <div className="flex items-start gap-3 mb-4">
                                        <div className="w-10 h-10 rounded-xl bg-[#FBADCC]/20 flex items-center justify-center shrink-0">
                                            <svg className="w-5 h-5 text-[#FBADCC]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium">{concert.venue}</p>
                                            <p className="text-sm text-gray-400 mt-1">{concert.location}</p>
                                        </div>
                                    </div>

                                    {concert.map_url?.includes("/maps/embed") ? (
                                        <iframe
                                            src={concert.map_url}
                                            className="w-full h-72 rounded-xl border border-[#383838]"
                                            loading="lazy"
                                            referrerPolicy="no-referrer-when-downgrade"
                                            allowFullScreen
                                            title="Lokasi Venue"
                                        />
                                    ) : (
                                        <div className="w-full min-h-48 flex flex-col items-center justify-center bg-[#1a1a1a] border border-dashed border-[#444] rounded-xl p-6 text-center">
                                            <svg className="w-10 h-10 text-gray-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                            <p className="text-gray-400 text-sm">Lokasi Google Maps belum tersedia</p>
                                            <p className="text-xs text-gray-500 mt-1">Embed URL Google Maps akan ditampilkan di sini.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="bg-[#272727] rounded-2xl border border-[#333] overflow-hidden">

                                    <div className="p-6 space-y-4">
                                        <h2 className="text-lg font-semibold mb-4">Ticket Tiers</h2>
                                        {ticketTiers.map((tier) => (
                                            <div key={tier.id} className="bg-[#1a1a1a] rounded-xl p-5 hover:bg-[#222] transition-colors border border-transparent hover:border-[#333]">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-12 h-12 rounded-xl bg-[#FBADCC]/20 flex items-center justify-center text-[#FBADCC] font-bold text-sm">
                                                            {(tier.name || "?").charAt(0)}
                                                        </div>
                                                        <div>
                                                            <h3 className="font-semibold text-lg">{tier.name}</h3>
                                                            <div className="flex items-center gap-3 text-sm text-gray-400">
                                                                <span>Quota: {tier.quota}</span>
                                                                <span>•</span>
                                                                <span>Sold: {tier.sold}</span>
                                                                <span>•</span>
                                                                <span className="text-[#FBADCC] font-medium">
                                                                    {new Intl.NumberFormat("id-ID", {
                                                                        style: "currency",
                                                                        currency: "IDR",
                                                                        minimumFractionDigits: 0
                                                                    }).format(Number(tier.price) || 0)}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3">
                                                        <div className="w-32">
                                                            <div className="flex justify-between text-xs mb-1">
                                                                <span className="text-gray-400">Available</span>
                                                                <span className="text-white">{(tier.quota || 0) - (tier.sold || 0)}</span>
                                                            </div>
                                                            <div className="w-full bg-[#272727] rounded-full h-2">
                                                                <div
                                                                    className="bg-[#FBADCC] rounded-full h-2 transition-all"
                                                                    style={{ width: `${tier.quota > 0 ? (tier.sold / tier.quota) * 100 : 0}%` }}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6">

                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                    <h2 className="text-lg font-semibold mb-4">Ticket Summary</h2>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center p-3 bg-[#1a1a1a] rounded-xl">
                                            <div>
                                                <p className="text-sm text-gray-400">Total Tickets</p>
                                                <p className="text-xl font-bold">{totalQuota.toLocaleString("id-ID")}</p>
                                            </div>
                                            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                                                <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <div className="flex justify-between items-center p-3 bg-[#1a1a1a] rounded-xl">
                                            <div>
                                                <p className="text-sm text-gray-400">Sold</p>
                                                <p className="text-xl font-bold text-green-400">{totalSold.toLocaleString("id-ID")}</p>
                                            </div>
                                            <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                                                <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <div className="flex justify-between items-center p-3 bg-[#1a1a1a] rounded-xl">
                                            <div>
                                                <p className="text-sm text-gray-400">Available</p>
                                                <p className="text-xl font-bold text-[#FBADCC]">{totalAvailable.toLocaleString("id-ID")}</p>
                                            </div>
                                            <div className="w-12 h-12 rounded-xl bg-[#FBADCC]/20 flex items-center justify-center">
                                                <svg className="w-6 h-6 text-[#FBADCC]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                        Concert Resolution
                                    <h2 className="text-lg font-semibold mb-2">
                                    </h2>

                                    <p className="text-sm text-gray-400 mb-4">
                                        Handle cancellations, refunds, or event rescheduling.
                                    </p>

                                    {resolutionSuccess && (
                                        <p className="text-sm text-green-400 mb-3">
                                            {resolutionSuccess}
                                        </p>
                                    )}

                                    {resolutionError && (
                                        <p className="text-sm text-red-400 mb-3">
                                            {resolutionError}
                                        </p>
                                    )}

                                    {concert.status === "cancelled" ? (
                                        <p className="text-sm text-gray-400">
                                            This concert has already been cancelled.
                                        </p>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setResolutionError("");
                                                    setShowResolutionForm(!showResolutionForm);
                                                }}
                                                className="w-full px-4 py-2.5 rounded-lg bg-[#FBADCC] text-black text-sm font-semibold hover:bg-[#f89abd]"
                                            >
                                                {showResolutionForm ? "Close Form" : "Resolve Concert"}
                                            </button>

                                            {showResolutionForm && (
                                                <form
                                                    onSubmit={handleResolveConcert}
                                                    className="mt-5 space-y-4"
                                                >
                                                    <div>
                                                        <label className="block text-sm mb-2">
                                                            Reason category
                                                        </label>
                                                        <select
                                                            value={incidentForm.reason_type}
                                                            onChange={(e) =>
                                                                setIncidentForm({
                                                                    ...incidentForm,
                                                                    reason_type: e.target.value,
                                                                    resolution: e.target.value === "organizer_fault" ||
                                                                        e.target.value === "platform_fault"
                                                                        ? "cancelled"
                                                                        : incidentForm.resolution,
                                                                    refund_mode: e.target.value === "organizer_fault" ||
                                                                        e.target.value === "platform_fault"
                                                                        ? "full"
                                                                        : incidentForm.refund_mode,
                                                                })
                                                            }
                                                            className="w-full bg-[#1a1a1a] border border-[#444] rounded-lg p-3 text-sm"
                                                        >
                                                            <option value="force_majeure">Force majeure</option>
                                                            <option value="organizer_fault">Organizer fault</option>
                                                            <option value="platform_fault">Platform fault</option>
                                                            <option value="other">Other</option>
                                                        </select>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm mb-2">
                                                            Explanation
                                                        </label>
                                                        <textarea
                                                            required
                                                            rows={3}
                                                            value={incidentForm.reason}
                                                            onChange={(e) =>
                                                                setIncidentForm({
                                                                    ...incidentForm,
                                                                    reason: e.target.value,
                                                                })
                                                            }
                                                            placeholder="Explain why this action is necessary..."
                                                            className="w-full bg-[#1a1a1a] border border-[#444] rounded-lg p-3 text-sm"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm mb-2">
                                                            Resolution
                                                        </label>
                                                        <select
                                                            value={incidentForm.resolution}
                                                            disabled={
                                                                incidentForm.reason_type === "organizer_fault" ||
                                                                incidentForm.reason_type === "platform_fault"
                                                            }
                                                            onChange={(e) =>
                                                                setIncidentForm({
                                                                    ...incidentForm,
                                                                    resolution: e.target.value,
                                                                })
                                                            }
                                                            className="w-full bg-[#1a1a1a] border border-[#444] rounded-lg p-3 text-sm disabled:opacity-50"
                                                        >
                                                            <option value="cancelled">Cancel concert</option>
                                                            <option value="rescheduled">Reschedule concert</option>
                                                        </select>
                                                    </div>

                                                    {incidentForm.resolution === "rescheduled" ? (
                                                        <div>
                                                            <label className="block text-sm mb-2">
                                                                New concert date
                                                            </label>
                                                            <input
                                                                type="datetime-local"
                                                                required
                                                                value={incidentForm.new_date}
                                                                onChange={(e) =>
                                                                    setIncidentForm({
                                                                        ...incidentForm,
                                                                        new_date: e.target.value,
                                                                    })
                                                                }
                                                                className="w-full bg-[#1a1a1a] border border-[#444] rounded-lg p-3 text-sm"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div>
                                                                <label className="block text-sm mb-2">
                                                                    Refund policy
                                                                </label>
                                                                <select
                                                                    value={incidentForm.refund_mode}
                                                                    disabled={
                                                                        incidentForm.reason_type === "organizer_fault" ||
                                                                        incidentForm.reason_type === "platform_fault"
                                                                    }
                                                                    onChange={(e) =>
                                                                        setIncidentForm({
                                                                            ...incidentForm,
                                                                            refund_mode: e.target.value,
                                                                        })
                                                                    }
                                                                    className="w-full bg-[#1a1a1a] border border-[#444] rounded-lg p-3 text-sm disabled:opacity-50"
                                                                >
                                                                    <option value="full">Full refund</option>
                                                                    <option value="partial">Partial refund</option>
                                                                </select>
                                                            </div>

                                                            {incidentForm.refund_mode === "partial" && (
                                                                <div>
                                                                    <label className="block text-sm mb-2">
                                                                        Refund percentage
                                                                    </label>
                                                                    <input
                                                                        type="number"
                                                                        min="1"
                                                                        max="99"
                                                                        required
                                                                        value={incidentForm.refund_percentage}
                                                                        onChange={(e) =>
                                                                            setIncidentForm({
                                                                                ...incidentForm,
                                                                                refund_percentage: e.target.value,
                                                                            })
                                                                        }
                                                                        className="w-full bg-[#1a1a1a] border border-[#444] rounded-lg p-3 text-sm"
                                                                    />
                                                                </div>
                                                            )}
                                                        </>
                                                    )}

                                                    <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
                                                        <p className="text-xs text-red-300">
                                                            This action affects ticket validity and/or refund processing.
                                                            Review the details before confirming.
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="submit"
                                                        disabled={submittingResolution}
                                                        className="w-full px-4 py-3 rounded-lg bg-red-500 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-50"
                                                    >
                                                        {submittingResolution
                                                            ? "Processing..."
                                                            : "Confirm Resolution"}
                                                    </button>
                                                </form>
                                            )}
                                        </>
                                    )}
                                </div>
                                <div className="bg-[#272727] rounded-2xl p-6 border border-[#333]">
                                    <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
                                    <button
                                        onClick={() => handleDelete(concert.id)}
                                        disabled={deletingId === concert.id}
                                        className="w-full px-4 py-2.5 bg-red-500/20 text-red-400 text-sm font-medium rounded-lg hover:bg-red-500/30 disabled:opacity-50 transition-colors"
                                    >
                                        {deletingId === concert.id ? "Removing..." : "Remove Concert"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminGuard>
    )
}