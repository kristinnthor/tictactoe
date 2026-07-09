import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import './InvitePanel.css'

interface Props {
  inviteUrl: string
  opponentPresent: boolean
}

export function InvitePanel({ inviteUrl, opponentPresent }: Props) {
  const [qr, setQr] = useState<string>('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(inviteUrl, {
      margin: 1,
      width: 320,
      color: { dark: '#1a0b2e', light: '#ede6ff' },
    })
      .then(setQr)
      .catch(() => setQr(''))
  }, [inviteUrl])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked — the field is selectable as a fallback */
    }
  }

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Tic Tac Toe Arcade', text: 'Play me!', url: inviteUrl })
      } catch {
        /* user dismissed */
      }
    } else {
      copy()
    }
  }

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  return (
    <section className={`invite ${opponentPresent ? 'invite--connected' : ''}`} aria-label="Invite a friend">
      <header className="invite__head">
        <span className={`invite__dot ${opponentPresent ? 'is-on' : ''}`} aria-hidden="true" />
        <h2 className="invite__title">
          {opponentPresent ? 'Opponent connected' : 'Invite a friend'}
        </h2>
      </header>

      {!opponentPresent && (
        <>
          <p className="invite__hint">
            Scan the code or share the link. You’re <b className="mark-x">X</b> — they’ll be{' '}
            <b className="mark-o">O</b>.
          </p>

          {qr && (
            <div className="invite__qr">
              <img src={qr} alt="QR code linking to this game session" width={168} height={168} />
            </div>
          )}

          <div className="invite__link">
            <input
              className="invite__url"
              type="text"
              readOnly
              value={inviteUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Invite link"
            />
          </div>

          <div className="invite__actions">
            <button type="button" className="btn btn--primary" onClick={copy}>
              {copied ? 'Copied!' : 'Copy link'}
            </button>
            {canShare && (
              <button type="button" className="btn btn--ghost" onClick={share}>
                Share…
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
