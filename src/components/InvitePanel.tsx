import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import './InvitePanel.css'
import { useT } from '../lib/i18n'

interface Props {
  inviteUrl: string
  opponentPresent: boolean
  players?: number
}

export function InvitePanel({ inviteUrl, opponentPresent, players = 2 }: Props) {
  const { t } = useT()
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
          {opponentPresent ? t('invite.connected') : t('invite.title')}
        </h2>
      </header>

      {!opponentPresent && (
        <>
          <p className="invite__hint">
            {players > 2
              ? t('invite.hintMulti')
              : t('invite.hint')
                  .split(/(\{x\}|\{o\})/g)
                  .map((part, i) =>
                    part === '{x}' ? (
                      <b key={i} className="mark-x">
                        X
                      </b>
                    ) : part === '{o}' ? (
                      <b key={i} className="mark-o">
                        O
                      </b>
                    ) : (
                      <span key={i}>{part}</span>
                    ),
                  )}
          </p>

          {qr && (
            <div className="invite__qr">
              <img src={qr} alt={t('invite.qrAlt')} width={168} height={168} />
            </div>
          )}

          <div className="invite__link">
            <input
              className="invite__url"
              type="text"
              readOnly
              value={inviteUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label={t('invite.linkLabel')}
            />
          </div>

          <div className="invite__actions">
            <button type="button" className="btn btn--primary" onClick={copy}>
              {copied ? t('invite.copied') : t('invite.copy')}
            </button>
            {canShare && (
              <button type="button" className="btn btn--ghost" onClick={share}>
                {t('invite.share')}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
