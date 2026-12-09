import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

interface ToastOpts {
  message: string
  action?: { label: string; onClick: () => void }
  duration?: number
}

const Ctx = createContext<(t: ToastOpts) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOpts & { id: number }) | null>(null)
  const timer = useRef<number>(undefined)
  const show = useCallback((t: ToastOpts) => {
    clearTimeout(timer.current)
    const id = Date.now()
    setToast({ ...t, id })
    timer.current = window.setTimeout(() => setToast((cur) => (cur?.id === id ? null : cur)), t.duration ?? 5000)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            className="sheet-in pointer-events-auto flex max-w-md items-center gap-4 rounded-2xl bg-plum-800 py-3 pr-3 pl-5 text-sm text-white shadow-2xl dark:bg-pink-50 dark:text-plum-900"
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                className="rounded-xl px-3 py-1.5 font-semibold text-pink-300 hover:bg-white/10 dark:text-pink-700 dark:hover:bg-pink-100"
                onClick={() => {
                  toast.action!.onClick()
                  setToast(null)
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
