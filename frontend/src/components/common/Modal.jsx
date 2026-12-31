import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ isOpen, onClose, title, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (!isOpen) return
    dialog.showModal()
    return () => dialog.close()
  }, [isOpen])

  return (
    <dialog className={'portal-dialog w-full max-w-lg ' + className} ref={ref}
      aria-label={typeof title === 'string' ? title : 'Details'}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      onCancel={e => { e.preventDefault(); onClose() }}>
      {isOpen && <article>
        <header>
          <h3>{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </header>
        {children}
      </article>}
    </dialog>
  )
}
