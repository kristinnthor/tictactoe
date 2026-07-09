import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Lang = 'en' | 'is'
export const LANGS: Lang[] = ['en', 'is']

const STORAGE_KEY = 'ttt.lang'

/** Flat catalogs; keys are identical across languages. {vars} interpolate. */
const en: Record<string, string> = {
  'home.tagline': 'Line ’em up. Light ’em up.',
  'home.howToPlay': 'How to play →',
  'home.online.label': 'Invite a friend',
  'home.online.starting': 'Starting…',
  'home.online.sub': 'Play live over a link or QR',
  'home.online.unavailable': 'Online play unavailable',
  'home.local.label': 'Pass & play',
  'home.local.sub': '2–4 players, one phone',
  'home.cpu.label': 'Vs computer',
  'home.cpu.sub': 'Beat the machine',
  'home.error': 'Couldn’t start an online game. Check your connection and try again.',

  'variant.advanced': 'Vanishing marks',
  'variant.advanced.sub': '3 marks each — your oldest disappears',
  'advanced.hint': 'Vanishing marks: you keep only 3 — placing a 4th removes your oldest.',

  'setup.local.title': 'Pass & play',
  'setup.cpu.title': 'Vs computer',
  'setup.yourName': 'Your name',
  'setup.players': 'Players',
  'setup.boardSize': '{n}×{n} board',
  'setup.playAs': 'Play as',
  'setup.xFirst': 'X moves first',
  'setup.difficulty': 'Difficulty',
  'setup.back': 'Back',
  'setup.start': 'Start',
  'setup.createGame': 'Create game',
  'difficulty.easy': 'easy',
  'difficulty.medium': 'medium',
  'difficulty.impossible': 'impossible',

  'game.playAgain': 'Play again',
  'game.resetBoard': 'Reset board',
  'game.resetScores': 'Reset scores',
  'game.resetScoresConfirm': 'Reset scores?',
  'game.cancel': 'Cancel',
  'game.menu': '← Menu',
  'game.draws': '{n} draws',
  'game.draws.one': '{n} draw',

  'status.waiting': 'Waiting for a second player…',
  'status.waitingMulti': 'Waiting for the other players…',
  'status.youWin': 'You win! 🎉',
  'status.wins': '{name} wins',
  'status.winsRound': '{name} wins the round',
  'status.draw': 'Cat’s game — it’s a draw',
  'status.yourMove': 'Your move',
  'status.opponentMove': 'Opponent’s move',
  'status.toMove': '{name} to move',
  'status.playerMove': '{name}’s move',

  'led.standby': 'stand by',
  'led.tied': 'tied',
  'led.roundDone': 'round done',
  'led.round': 'round {n}',

  'invite.title': 'Invite a friend',
  'invite.connected': 'Opponent connected',
  'invite.hint': 'Scan the code or share the link. You’re {x} — they’ll be {o}.',
  'invite.hintMulti': 'Share the link or QR so everyone can join.',
  'invite.copy': 'Copy link',
  'invite.copied': 'Copied!',
  'invite.share': 'Share…',
  'invite.qrAlt': 'QR code linking to this game session',
  'invite.linkLabel': 'Invite link',

  'online.notFoundTitle': 'Game not found',
  'online.notFound': 'That game session no longer exists.',
  'online.connecting': 'Connecting to the session…',
  'online.spectator': 'This game is full — you’re watching as a spectator.',
  'online.startNew': 'Start a new game →',
  'online.joinError': 'Could not join the game.',

  'names.playerX': 'Player X',
  'names.playerO': 'Player O',
  'names.playerY': 'Player Y',
  'names.playerZ': 'Player Z',
  'names.you': 'You',
  'names.computer': 'Computer',

  'about.title': 'How to play',
  'about.lede': 'Two players, one 3×3 grid, one goal: line up three of your mark before your rival does.',
  'about.rules.h': 'The rules',
  'about.rules.1': '<x>X</x> always goes first. Players alternate turns, one mark per turn.',
  'about.rules.2': 'Get three of your marks in a row — across, down, or diagonally — to win the round.',
  'about.rules.3': 'If every square fills up with no three-in-a-row, it’s a draw (a “cat’s game”).',
  'about.rules.4': 'The retro scoreboard up top keeps a running tally across rounds. First to bragging rights wins.',
  'about.rules.5': 'Play with 2–4 players — the board grows to fit (3×3, 4×4, 5×5) and the extra signs are <y>Y</y> and <z>Z</z>. Still first to three in a row.',
  'about.invite.h': 'Playing with a friend',
  'about.invite.1': 'Tap <b>Invite a friend</b> to create a game session.',
  'about.invite.2': 'Share the link, or let them scan the QR code with their phone camera.',
  'about.invite.3': 'When they open it, you’re both in the same game — you play <x>X</x>, they play <o>O</o>, and moves sync live.',
  'about.invite.4': 'No sign-up, no account. The session lives as long as you’re playing.',
  'about.install.h': 'Add it to your phone',
  'about.install.1': '<b>iPhone:</b> open in Safari, tap Share, then <b>Add to Home Screen</b>.',
  'about.install.2': '<b>Android:</b> open in Chrome, tap the menu, then <b>Install app</b> / Add to Home Screen.',
  'about.install.3': 'It launches full-screen like a native app and works even when you’re offline.',
  'about.back': '← Back to the game',
  'lang.switchTo': 'Íslenska',
}

const is: Record<string, string> = {
  'home.tagline': 'Raðaðu upp. Kveiktu á þeim.',
  'home.howToPlay': 'Hvernig á að spila →',
  'home.online.label': 'Bjóða vini',
  'home.online.starting': 'Byrja…',
  'home.online.sub': 'Spilaðu í beinni með hlekk eða QR',
  'home.online.unavailable': 'Netspilun er ekki í boði',
  'home.local.label': 'Skiptast á',
  'home.local.sub': '2–4 leikmenn, einn sími',
  'home.cpu.label': 'Á móti tölvu',
  'home.cpu.sub': 'Sigraðu vélina',
  'home.error': 'Tókst ekki að hefja netleik. Athugaðu tenginguna og reyndu aftur.',

  'variant.advanced': 'Hverfandi tákn',
  'variant.advanced.sub': '3 tákn hvor — elsta táknið hverfur',
  'advanced.hint': 'Hverfandi tákn: þú heldur aðeins 3 — fjórða táknið fjarlægir það elsta.',

  'setup.local.title': 'Skiptast á',
  'setup.cpu.title': 'Á móti tölvu',
  'setup.yourName': 'Nafnið þitt',
  'setup.players': 'Leikmenn',
  'setup.boardSize': '{n}×{n} borð',
  'setup.playAs': 'Spila sem',
  'setup.xFirst': 'X byrjar',
  'setup.difficulty': 'Erfiðleikastig',
  'setup.back': 'Til baka',
  'setup.start': 'Byrja',
  'setup.createGame': 'Búa til leik',
  'difficulty.easy': 'létt',
  'difficulty.medium': 'miðlungs',
  'difficulty.impossible': 'ómögulegt',

  'game.playAgain': 'Spila aftur',
  'game.resetBoard': 'Hreinsa borð',
  'game.resetScores': 'Núllstilla stig',
  'game.resetScoresConfirm': 'Núllstilla stig?',
  'game.cancel': 'Hætta við',
  'game.menu': '← Valmynd',
  'game.draws': '{n} jafntefli',
  'game.draws.one': '{n} jafntefli',

  'status.waiting': 'Bíð eftir öðrum leikmanni…',
  'status.waitingMulti': 'Bíð eftir hinum leikmönnunum…',
  'status.youWin': 'Þú vinnur! 🎉',
  'status.wins': '{name} vinnur',
  'status.winsRound': '{name} vinnur umferðina',
  'status.draw': 'Jafntefli',
  'status.yourMove': 'Þinn leikur',
  'status.opponentMove': 'Leikur andstæðings',
  'status.toMove': '{name} á leik',
  'status.playerMove': '{name} á leik',

  'led.standby': 'bID',
  'led.tied': 'jafnt',
  'led.roundDone': 'lokid',
  'led.round': 'umferd {n}',

  'invite.title': 'Bjóða vini',
  'invite.connected': 'Andstæðingur tengdur',
  'invite.hint': 'Skannaðu kóðann eða deildu hlekknum. Þú ert {x} — hinn verður {o}.',
  'invite.hintMulti': 'Deildu hlekknum eða QR svo allir geti tengst.',
  'invite.copy': 'Afrita hlekk',
  'invite.copied': 'Afritað!',
  'invite.share': 'Deila…',
  'invite.qrAlt': 'QR-kóði sem tengir á þennan leik',
  'invite.linkLabel': 'Boðshlekkur',

  'online.notFoundTitle': 'Leikur fannst ekki',
  'online.notFound': 'Þessi leikur er ekki lengur til.',
  'online.connecting': 'Tengist leiknum…',
  'online.spectator': 'Þessi leikur er fullur — þú fylgist með sem áhorfandi.',
  'online.startNew': 'Byrja nýjan leik →',
  'online.joinError': 'Tókst ekki að tengjast leiknum.',

  'names.playerX': 'Leikmaður X',
  'names.playerO': 'Leikmaður O',
  'names.playerY': 'Leikmaður Y',
  'names.playerZ': 'Leikmaður Z',
  'names.you': 'Þú',
  'names.computer': 'Tölva',

  'about.title': 'Hvernig á að spila',
  'about.lede': 'Tveir leikmenn, eitt 3×3 borð, eitt markmið: raðaðu þremur af þínu tákni á undan andstæðingnum.',
  'about.rules.h': 'Reglurnar',
  'about.rules.1': '<x>X</x> byrjar alltaf. Leikmenn skiptast á, eitt tákn í einu.',
  'about.rules.2': 'Fáðu þrjú tákn í röð — lárétt, lóðrétt eða á ská — til að vinna umferðina.',
  'about.rules.3': 'Ef öll reit fyllast án þriggja í röð er það jafntefli.',
  'about.rules.4': 'Retró-stigataflan efst heldur utan um stigin milli umferða. Sá sem er fyrstur í mark vinnur.',
  'about.rules.5': 'Spilaðu með 2–4 leikmönnum — borðið stækkar (3×3, 4×4, 5×5) og aukatáknin eru <y>Y</y> og <z>Z</z>. Enn þarf þrjú í röð.',
  'about.invite.h': 'Að spila með vini',
  'about.invite.1': 'Ýttu á <b>Bjóða vini</b> til að búa til leik.',
  'about.invite.2': 'Deildu hlekknum eða láttu þau skanna QR-kóðann með símamyndavélinni.',
  'about.invite.3': 'Þegar þau opna hann eruð þið í sama leik — þú spilar <x>X</x>, þau spila <o>O</o>, og leikir samstillast í beinni.',
  'about.invite.4': 'Engin skráning, enginn aðgangur. Leikurinn lifir á meðan þið spilið.',
  'about.install.h': 'Bættu því á símann',
  'about.install.1': '<b>iPhone:</b> opnaðu í Safari, ýttu á Deila og svo <b>Bæta á heimaskjá</b>.',
  'about.install.2': '<b>Android:</b> opnaðu í Chrome, ýttu á valmynd og svo <b>Setja upp app</b> / Bæta á heimaskjá.',
  'about.install.3': 'Það opnast í fullri stærð eins og venjulegt app og virkar líka án nettengingar.',
  'about.back': '← Til baka í leikinn',
  'lang.switchTo': 'English',
}

const catalogs: Record<Lang, Record<string, string>> = { en, is }

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'is') return saved
  } catch {
    /* ignore */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'en'
  return nav.startsWith('is') ? 'is' : 'en'
}

export type TFunc = (key: string, vars?: Record<string, string | number>) => string

interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: TFunc
}

const I18nContext = createContext<Ctx | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang)

  // Keep <html lang> in sync for accessibility / correct hyphenation.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      /* ignore */
    }
  }, [])

  const t = useCallback<TFunc>(
    (key, vars) => {
      let str = catalogs[lang][key] ?? catalogs.en[key] ?? key
      if (vars) {
        // split/join replaces every occurrence (e.g. "{n}×{n}")
        for (const [k, v] of Object.entries(vars)) str = str.split(`{${k}}`).join(String(v))
      }
      return str
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useT(): Ctx {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useT must be used within I18nProvider')
  return ctx
}
