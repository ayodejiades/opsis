import { useState, type FormEvent } from 'react'
import { sms } from '../lib/guide'
import type { Report } from '../lib/reports'
import { Button, Card, Field, field } from './ui'

export function TextMode({ reports }: { reports: Report[] }) {
  const [message, setMessage] = useState('IKORODU TBS')
  const [answer, setAnswer] = useState('')
  const send = (e: FormEvent) => {
    e.preventDefault()
    setAnswer(sms(message, reports))
  }
  return (
    <Card className="max-w-2xl space-y-4">
      <h2 className="text-2xl">For a phone without internet</h2>
      <p>
        This is a preview of the text message service. It runs the same guide as the app. No SMS number is live yet: that needs a gateway, costed in our
        feasibility study.
      </p>
      <form onSubmit={send} className="space-y-3">
        <Field label="Your message">
          <input className={field} value={message} onChange={(e) => setMessage(e.target.value)} autoComplete="off" />
        </Field>
        <Button look="navy" type="submit">
          Send
        </Button>
      </form>
      <p aria-live="polite" className="whitespace-pre-line rounded-control bg-sunk p-4 empty:hidden">
        {answer}
      </p>
    </Card>
  )
}
