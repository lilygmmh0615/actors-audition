import { useTranslation } from 'react-i18next'
import { ref, set, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { dealMissions } from '../lib/gameLogic'
import { ALL_MISSION_CARDS } from '../lib/gameData'

export default function Lobby({ roomCode, playerId, gameState, onLeave }) {
  const { t } = useTranslation()
  const players = Object.values(gameState.players || {})
  const isCreator = gameState.meta.creatorId === playerId
  const me = gameState.players?.[playerId]

  const totalRounds = gameState.meta.totalRounds || 10

  async function handleSetRounds(n) {
    const clamped = Math.max(1, Math.min(20, n))
    await update(ref(db), { [`games/${roomCode}/meta/totalRounds`]: clamped })
  }

  async function handleStart() {
    if (players.length < 2) return
    // 发任务牌
    const dealt = dealMissions(players.length, ALL_MISSION_CARDS)
    const updates = {}
    players.forEach((p, i) => {
      updates[`games/${roomCode}/players/${p.id}/dealtMissions`] = dealt[i]
    })
    updates[`games/${roomCode}/meta/phase`] = 'setup'
    await update(ref(db), updates)
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-6 pt-12">
      <h1 className="text-2xl font-bold text-purple-700 mb-1">演员找戏</h1>
      <p className="text-gray-400 text-xs mb-6">Actor's Audition</p>

      {/* 房间码 */}
      <div className="bg-purple-50 border border-purple-200 rounded-2xl px-8 py-4 mb-6 text-center">
        <p className="text-xs text-gray-400 mb-1">{t('roomCode')}</p>
        <p className="text-4xl font-bold text-purple-700 tracking-widest">{roomCode}</p>
      </div>

      {/* 玩家列表 */}
      <div className="w-full max-w-sm mb-6">
        <p className="text-xs text-gray-400 mb-2">{t('waitingForPlayers')}</p>
        <div className="flex flex-col gap-2">
          {players.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3 bg-white border rounded-xl px-4 py-3"
            >
              <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-sm font-medium">
                {p.name[0].toUpperCase()}
              </div>
              <span className="text-sm font-medium">{p.name}</span>
              {p.id === gameState.meta.creatorId && (
                <span className="ml-auto text-xs text-purple-500 bg-purple-50 px-2 py-0.5 rounded-full">
                  {t('roomOwner')}
                </span>
              )}
              {p.id === playerId && p.id !== gameState.meta.creatorId && (
                <span className="ml-auto text-xs text-gray-400">({t('你')})</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 开始按钮（只有房主能看到） */}
      {isCreator && (
        <div className="w-full max-w-sm flex flex-col gap-3">
          {/* Rounds picker */}
          <div className="flex items-center bg-white border rounded-xl px-4 py-3">
            <span className="text-sm text-gray-500 flex-1">{t('totalRounds')}</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleSetRounds(totalRounds - 1)}
                className="w-8 h-8 flex items-center justify-center border rounded-lg text-gray-500 text-lg leading-none"
              >
                −
              </button>
              <span className="text-lg font-bold text-purple-700 w-6 text-center">{totalRounds}</span>
              <button
                onClick={() => handleSetRounds(totalRounds + 1)}
                className="w-8 h-8 flex items-center justify-center border rounded-lg text-gray-500 text-lg leading-none"
              >
                +
              </button>
            </div>
          </div>
          <button
            onClick={handleStart}
            disabled={players.length < 2}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium disabled:opacity-40"
          >
            {t('startGame')} ({players.length} {t('players')})
          </button>
          <p className="text-xs text-gray-400 text-center">{t('minPlayers')}</p>
        </div>
      )}

      {!isCreator && (
        <p className="text-sm text-gray-400">{t('waitingForPlayers')}</p>
      )}

      <button
        onClick={onLeave}
        className="mt-8 text-xs text-gray-300"
      >
        {t('leaveRoom')}
      </button>
    </div>
  )
}