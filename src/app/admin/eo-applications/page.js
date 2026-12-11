"use client";

import { useCallback, useEffect, useState } from "react";
import AdminGuard from "@/components/admin/guardAdmin";
import SidebarAdmin from "@/components/admin/sidebarADM";
import { adminApi } from "../../../../lib/api";
import { RefreshCw, Check, X, Mail, Clock } from "lucide-react";

const getPayload = (res) => {
    const data = res?.data?.data ?? res?.data ?? res;

    if (Array.isArray(data)) return data;

    return (
        data?.items ??
        data?.rows ??
        data?.data ??
        []
    );
};

export default function EOApplicationsPage() {
    const [applications, setApplications] = useState([]);
    const [status, setStatus] = useState("pending");
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState(null);
    const [error, setError] = useState("");

    const fetchApplications = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const res = await adminApi.getEOApplications({
                status,
                limit: 100
            });

            setApplications(getPayload(res));
        } catch (err) {
            setError(err.message || "Failed to load applications");
        } finally {
            setLoading(false);
        }
    }, [status]);

    useEffect(() => {
        fetchApplications();
    }, [fetchApplications]);

    const handleApprove = async (id) => {
        const confirmed = window.confirm(
            "Approve this application? An EO account will be created and login credentials will be emailed."
        );

        if (!confirmed) return;

        setActionId(id);
        setError("");

        try {
            await adminApi.approveEOApplication(id);
            await fetchApplications();
            alert("Application approved. Credentials have been sent by email.");
        } catch (err) {
            setError(err.message || "Failed to approve application");
        } finally {
            setActionId(null);
        }
    };

    const handleReject = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to reject this application?"
        );

        if (!confirmed) return;

        setActionId(id);
        setError("");

        try {
            await adminApi.rejectEOApplication(id);
            await fetchApplications();
        } catch (err) {
            setError(err.message || "Failed to reject application");
        } finally {
            setActionId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    return (
        <AdminGuard>
            <div className="min-h-screen flex bg-[#131313] text-white">
                <SidebarAdmin />

                <main className="flex-1 min-w-0 p-6 lg:p-8">
                    <div className="max-w-7xl mx-auto">

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold">
                                    EO Applications
                                </h1>

                                <p className="text-sm text-gray-400 mt-2">
                                    Review and manage Event Organizer registration requests.
                                </p>
                            </div>

                            <button
                                onClick={fetchApplications}
                                disabled={loading}
                                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#272727] border border-[#333] hover:border-[#FBADCC] text-sm disabled:opacity-50"
                            >
                                <RefreshCw
                                    size={16}
                                    className={loading ? "animate-spin" : ""}
                                />
                                Refresh
                            </button>
                        </div>

                        <div className="flex gap-5 border-b border-[#333] mb-6">
                            {["pending", "approved", "rejected"].map((item) => (
                                <button
                                    key={item}
                                    onClick={() => setStatus(item)}
                                    className={`pb-3 text-sm font-semibold border-b-2 capitalize ${
                                        status === item
                                            ? "border-[#FBADCC] text-[#FBADCC]"
                                            : "border-transparent text-gray-400 hover:text-white"
                                    }`}
                                >
                                    {item}
                                </button>
                            ))}
                        </div>

                        {error && (
                            <div className="mb-5 p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-sm">
                                {error}
                            </div>
                        )}

                        <div className="bg-[#1d1d1d] border border-[#333] rounded-2xl overflow-hidden">

                            {loading ? (
                                <div className="py-20 text-center text-gray-400">
                                    <RefreshCw
                                        className="animate-spin mx-auto mb-3"
                                        size={25}
                                    />
                                    Loading applications...
                                </div>
                            ) : applications.length === 0 ? (
                                <div className="py-20 text-center">
                                    <Mail
                                        size={35}
                                        className="mx-auto mb-3 text-gray-600"
                                    />

                                    <p className="font-semibold text-gray-300">
                                        No {status} applications
                                    </p>

                                    <p className="text-sm text-gray-500 mt-2">
                                        Applications with this status will appear here.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-[#333]">
                                    {applications.map((application) => (
                                        <div
                                            key={application.id}
                                            className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                                        >
                                            <div className="flex items-start gap-4 min-w-0">
                                                <div className="w-11 h-11 shrink-0 rounded-xl bg-[#FBADCC]/10 flex items-center justify-center">
                                                    <Mail
                                                        size={20}
                                                        className="text-[#FBADCC]"
                                                    />
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="font-semibold break-all">
                                                        {application.email}
                                                    </p>

                                                    <p className="text-xs text-gray-500 mt-2 flex items-center gap-2">
                                                        <Clock size={13} />
                                                        Submitted: {formatDate(application.created_at)}
                                                    </p>

                                                    <p className="text-xs text-gray-500 mt-1">
                                                        Application ID: #{application.id}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3">
                                                <span
                                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize ${
                                                        status === "pending"
                                                            ? "bg-yellow-500/10 text-yellow-400"
                                                            : status === "approved"
                                                            ? "bg-green-500/10 text-green-400"
                                                            : "bg-red-500/10 text-red-400"
                                                    }`}
                                                >
                                                    {application.status}
                                                </span>

                                                {status === "pending" && (
                                                    <>
                                                        <button
                                                            onClick={() => handleApprove(application.id)}
                                                            disabled={actionId === application.id}
                                                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-500 text-white text-sm font-semibold disabled:opacity-50"
                                                        >
                                                            <Check size={16} />
                                                            Approve
                                                        </button>

                                                        <button
                                                            onClick={() => handleReject(application.id)}
                                                            disabled={actionId === application.id}
                                                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600/10 border border-red-500/20 hover:bg-red-600/20 text-red-400 text-sm font-semibold disabled:opacity-50"
                                                        >
                                                            <X size={16} />
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                    </div>
                </main>
            </div>
        </AdminGuard>
    );
}