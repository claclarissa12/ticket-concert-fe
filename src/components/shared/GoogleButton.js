'use client'

import { useEffect, useRef, useState } from "react"

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
const SCRIPT_SRC = "https://accounts.google.com/gsi/client"

export default function GoogleButton({ onCredential, text = "signin_with" }) {
    const boxRef = useRef(null)
    const callbackRef = useRef(onCredential)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        callbackRef.current = onCredential
    }, [onCredential])

    useEffect(() => {
        if (!CLIENT_ID) return

        const render = () => {
            if (!window.google || !boxRef.current) return
            window.google.accounts.id.initialize({
                client_id: CLIENT_ID,
                callback: (res) => callbackRef.current(res.credential),
            })
            boxRef.current.innerHTML = ""
            window.google.accounts.id.renderButton(boxRef.current, {
                theme: "filled_black",
                size: "large",
                shape: "pill",
                text,
                width: Math.min(boxRef.current.offsetWidth || 320, 400),
            })
        }

        if (window.google?.accounts?.id) {
            render()
            return
        }

        let script = document.querySelector(`script[src="${SCRIPT_SRC}"]`)
        if (!script) {
            script = document.createElement("script")
            script.src = SCRIPT_SRC
            script.async = true
            document.head.appendChild(script)
        }
        const onError = () => {
            script.remove()
            setFailed(true)
        }
        script.addEventListener("load", render)
        script.addEventListener("error", onError)
        return () => {
            script.removeEventListener("load", render)
            script.removeEventListener("error", onError)
        }
    }, [text])

    if (!CLIENT_ID) return <p className="text-center text-xs text-red-400">NEXT_PUBLIC_GOOGLE_CLIENT_ID belum diisi.</p>
    if (failed) return <p className="text-center text-xs text-red-400">Gagal memuat Google Sign-In.</p>

    return <div ref={boxRef} className="flex min-h-[44px] w-full justify-center" />
}
