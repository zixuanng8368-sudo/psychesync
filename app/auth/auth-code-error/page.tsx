"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"

// Dummy subscribe: does nothing and attaches no listeners
const noopSubscribe = () => () => {}

export default function AuthCodeErrorPage() {
  const hash = useSyncExternalStore(
    noopSubscribe,
    () => window.location.hash.slice(1),
    () => ""
  )

  const params = new URLSearchParams(hash)
  const error = params.get("error")
  const errorCode = params.get("error_code")
  const errorDescription = params.get("error_description")

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-6 shadow-sm">
        <h1 className="text-xl font-bold text-red-700">Authentication Error</h1>

        <p className="mt-3 text-sm text-red-600">
          {errorDescription || error || "An unknown authentication error occurred."}
        </p>

        {errorCode && (
          <code className="mt-2 inline-block rounded bg-red-100 px-2 py-1 text-xs text-red-800">
            Code: {errorCode}
          </code>
        )}

        <div className="mt-6">
          <Link
            href="/auth/login"
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </main>
  )
}