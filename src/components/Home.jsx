import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, set, get } from 'firebase/database'
import { db } from '../lib/firebase'
import { generateRoomCode, dealMissions } from '../lib/gameLogic'
import { ALL_MISSION_CARDS } from '../lib/gameData'

export default function Home({ playerId, onJoin }) {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const [mode, setMode] = useState(null) // 'create' | 'join'
  const [name, setName] = useState(localStorage.getItem('playerName') || '')
  const [roomCode, setRoomCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate() {
    if (!name.trim()) return setError(t('enterNameError'))
    setLoading(true)
    const code = generateRoomCode()
    const playerData = {
      id: playerId,
      name: name.trim(),
      identityCard: null,
      missionCards: [],
      validVotes: 5,
      bidTokens: 50,
      currentScore: 0,
      setupDone: false,
    }
    await set(ref(db, `games/${code}`), {
      meta: {
        phase: 'lobby',
        createdAt: Date.now(),
        totalRounds: 10,
        currentRound: 1,
        hostOrder: [playerId],
        currentHost: playerId,
        creatorId: playerId,
      },
      players: { [playerId]: playerData },
    })
    onJoin(code, name.trim())
    setLoading(false)
  }

  async function handleJoin() {
    if (!name.trim()) return setError(t('enterNameError'))
    if (!roomCode.trim()) return setError(t('enterRoomCodeError'))
    setLoading(true)
    const snap = await get(ref(db, `games/${roomCode}`))
    if (!snap.exists()) {
      setError(t('roomNotFound'))
      setLoading(false)
      return
    }
    const game = snap.val()
    if (game.meta.phase !== 'lobby') {
      setError(t('gameAlreadyStarted'))
      setLoading(false)
      return
    }
    await set(ref(db, `games/${roomCode}/players/${playerId}`), {
      id: playerId,
      name: name.trim(),
      identityCard: null,
      missionCards: [],
      validVotes: 5,
      bidTokens: 50,
      currentScore: 0,
      setupDone: false,
    })
    // 更新主持人顺序
    const order = game.meta.hostOrder || []
    await set(ref(db, `games/${roomCode}/meta/hostOrder`), [...order, playerId])
    onJoin(roomCode, name.trim())
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <h1 className="text-3xl font-bold text-purple-700 mb-1">{t('appTitle')}</h1>
      <p className="text-gray-400 text-sm mb-8">{t('appSubtitle')}</p>

      {!mode && (
        <div className="w-full max-w-sm flex flex-col gap-3">
          <button
            onClick={() => setMode('create')}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium"
          >
            {t('createRoom')}
          </button>
          <button
            onClick={() => setMode('join')}
            className="w-full py-3 border border-purple-300 text-purple-600 rounded-xl font-medium"
          >
            {t('joinRoom')}
          </button>
        </div>
      )}

      {mode && (
        <div className="w-full max-w-sm flex flex-col gap-3">
          <input
            className="w-full px-4 py-3 border rounded-xl text-base outline-none focus:border-purple-400"
            placeholder={t('enterName')}
            value={name}
            onChange={e => setName(e.target.value)}
          />
          {mode === 'join' && (
            <input
              className="w-full px-4 py-3 border rounded-xl text-base outline-none focus:border-purple-400"
              placeholder={t('enterRoomCode')}
              value={roomCode}
              onChange={e => setRoomCode(e.target.value)}
              maxLength={6}
            />
          )}
          {error && <p className="text-red-500 text-xs text-center">{error}</p>}
          <button
            onClick={mode === 'create' ? handleCreate : handleJoin}
            disabled={loading}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium disabled:opacity-40"
          >
            {loading ? '...' : t('confirm')}
          </button>
          <button
            onClick={() => { setMode(null); setError('') }}
            className="text-gray-400 text-sm text-center"
          >
            {t('back')}
          </button>
        </div>
      )}
    </div>
  )
}