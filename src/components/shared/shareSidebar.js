"use client"

import { useCallback, useEffect, useState } from "react"
import { authApi } from "../../../lib/api"
import { useRouter } from "next/navigation"

export default function SidebarAccount({ roleLabel }) {
    const [user, setUser] = useState(null)
    const [imageError, setImageError] = useState(false)

    const router = useRouter()

    function handleLogout() {
        localStorage.removeItem("token")
        localStorage.removeItem("user")

        router.replace("/login")
        router.refresh()
    }

    const fetchUser = useCallback(async () => {
        try {
            const response = await authApi.getme()

            // Adjust this if your API response has a different structure.
            const data = response.data?.data ?? response.data

            setUser(data)
            setImageError(false)

            console.log("Sidebar user:", data)
            console.log("Avatar URL:", data?.avatar_url)

        } catch (err) {
            console.error("Failed to fetch sidebar profile:", err)
        }
    }, [])

    useEffect(() => {
        fetchUser()

        window.addEventListener("profile-updated", fetchUser)

        return () => {
            window.removeEventListener("profile-updated", fetchUser)
        }
    }, [fetchUser])

    const name = user?.name || "Loading..."

    const initials = (user?.name || "User")
        .split(" ")
        .filter(Boolean)
        .map(word => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()

    const apiBase = process.env.NEXT_PUBLIC_API_URL
    ?.replace(/\/api\/?$/, "")
    .replace(/\/$/, "")

    const avatarUrl = user?.avatar_url
        ? `${apiBase}${user.avatar_url}`
        : null


return (
    <div className="space-y-2">
        {/* Account information */}
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-[#1a1a1a]/40">
            <div className="relative shrink-0">
                {avatarUrl && !imageError ? (
                    <img
                        src={avatarUrl}
                        alt={`${name}'s profile`}
                        className="w-10 h-10 rounded-full object-cover"
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <div className="w-10 h-10 rounded-full bg-[#FBADCC] flex items-center justify-center text-white font-semibold text-sm">
                        {initials || "?"}
                    </div>
                )}
            </div>

            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                    {name}
                </p>

                <p className="text-[11px] text-gray-500 truncate">
                    {roleLabel}
                </p>
            </div>
        </div>

        {/* Logout button */}
        <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-sm text-red-400 hover:bg-red-400/10 transition-colors"
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6A2.25 2.25 0 005.25 5.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M18 15l3-3m0 0l-3-3m3 3H9"
                />
            </svg>

            <span>Logout</span>
        </button>
    </div>
)

}