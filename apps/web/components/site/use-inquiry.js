'use client'

import { useState } from 'react'
import { SHARED_API } from '@/lib/site'

const BLANK = { name: '', email: '', phone: '', message: '' }

export function useInquiry(startingMessage = '') {
  const [form, setForm] = useState({ ...BLANK, message: startingMessage })
  const [status, setStatus] = useState('idle') // idle, sending or sent
  const [error, setError] = useState('')

  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm((current) => ({ ...current, [name]: e.target.value }))
  })

  const submit = async (event, extra = {}) => {
    event.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setError('')
    try {
      const res = await fetch(`${SHARED_API}/api/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, ...extra })
      })
      const body = await res.json()
      if (!body.success) throw new Error(body.error?.message)
      setForm({ ...BLANK, message: startingMessage })
      setStatus('sent')
    } catch (err) {
      setError(err.name === 'Error' && err.message ? err.message : 'Your enquiry could not be sent. Please try again or message us on WhatsApp.')
      setStatus('idle')
    }
  }

  return { field, submit, status, error, reset: () => setStatus('idle') }
}
