import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { IDENTITY_CARDS, MISSION_CARDS, SCENE_CARDS, GENRE_NAMES } from '../lib/gameData'
import { calcHeldMissions, calcGuessScore, calcGuessedPenalty } from '../lib/gameLogic'

export default function FinalScoring({ roomCode, playerId, gameState, onLeave }) {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const gLabel = (g) => isZh ? g : (GENRE_NAMES[g] || g)

  const players = Object.values(gameState.players || {})
  const me = gameState.players?.[playerId]
  const finalData = gameState.finalScoring || {}
  const guesses = finalData.guesses || {}
  const revealed = finalData.revealed || false
  const allRounds = Object.values(gameState.rounds || {})

  const [myGuesses, setMyGuesses] = useState(guesses[playerId] || {})
  const [submitted, setSubmitted] = useState(!!guesses[playerId])

  const otherPlayers = players.filter(p => p.id !== playerId)

  async function handleSubmit() {
    if (Object.keys(myGuesses).length !== otherPlayers.length) return
    await update(ref(db), {
      [`games/${roomCode}/finalScoring/guesses/${playerId}`]: myGuesses,
    })
    setSubmitted(true)
  }

  // 主持人揭晓
  async function handleReveal() {
    const allSubmitted = players.every(p => guesses[p.id])
    if (!allSubmitted) return

    // 计算最终得分
    const updates = {}
    players.forEach(player => {
      const heldMissions = (player.missionCards || []).map(id => id.replace(/-\d+$/, ''))
      const heldScore = calcHeldMissions(heldMissions, allRounds, player.id)
      const myGuessMap = guesses[player.id] || {}
      const actualIdentities = {}
      players.forEach(p => { actualIdentities[p.id] = p.identityCard })
      const hasEagleEye = heldMissions.includes('eagle-eye')
      const guessScore = calcGuessScore(myGuessMap, actualIdentities, hasEagleEye)
      const guessedPenalty = calcGuessedPenalty(player.id, guesses, player.identityCard)
      const finalScore = (player.currentScore || 0) + heldScore + guessScore + guessedPenalty
      updates[`games/${roomCode}/players/${player.id}/finalScore`] = finalScore
    })

    // 找赢家
    let maxScore = -Infinity, winnerId = null
    players.forEach(p => {
      const s = updates[`games/${roomCode}/players/${p.id}/finalScore`]
      if (s > maxScore) { maxScore = s; winnerId = p.id }
    })

    updates[`games/${roomCode}/finalScoring/revealed`] = true
    updates[`games/${roomCode}/finalScoring/winnerId`] = winnerId
    await update(ref(db), updates)
  }

  const submittedCount = players.filter(p => guesses[p.id]).length
  const isCreator = gameState.meta?.creatorId === playerId
  const winner = revealed ? gameState.players?.[finalData.winnerId] : null
  const myFinalScore = me?.finalScore

  // 已揭晓
  if (revealed) {
    const sortedRounds = Object.entries(gameState.rounds || {})
      .sort(([a], [b]) => parseInt(a) - parseInt(b))
    const sortedPlayers = [...players].sort((a, b) => (b.finalScore ?? 0) - (a.finalScore ?? 0))

    return (
      <div className="min-h-screen p-4 pb-24">
        <div className="text-center mb-4">
          <div className="text-4xl mb-2">🎬</div>
          <h2 className="text-xl font-bold text-purple-700">{t('gameOver')}</h2>
        </div>

        {/* Winner + my rank */}
        <div className="bg-white border rounded-xl p-4 mb-4 flex flex-col gap-2">
          {winner && (
            <div className="flex items-center gap-3 py-2 border-b">
              <span className="text-sm font-bold w-5 text-gray-400">1</span>
              <span className="text-sm font-medium flex-1 text-yellow-700">{winner.name}</span>
              <span className="text-xs mr-1">🏆</span>
              <span className="text-sm font-bold text-yellow-700">{winner.finalScore ?? 0}</span>
            </div>
          )}
          {me && me.id !== finalData.winnerId && (
            <div className="flex items-center gap-3 py-2">
              <span className="text-sm font-bold w-5 text-gray-400">
                {sortedPlayers.findIndex(p => p.id === playerId) + 1}
              </span>
              <span className="text-sm font-medium flex-1">我</span>
              <span className="text-sm font-bold text-purple-700">{me.finalScore ?? 0}</span>
            </div>
          )}
        </div>

        {/* Round history */}
        <p className="text-xs font-semibold text-gray-500 mb-2 px-1">{t('roundReview')}</p>
        {sortedRounds.map(([roundNum, round]) => {
          const scene = SCENE_CARDS.find(s => s.id === round.sceneCardId)
          const castings = Object.entries(round.castings || {})
          if (!round.genre && castings.length === 0) return null
          return (
            <div key={roundNum} className="bg-white border rounded-xl p-3 mb-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500">{t('roundN', { n: roundNum })}</span>
                <div className="flex items-center gap-1.5">
                  {scene && <span className="text-xs text-gray-400">{isZh ? scene.title : (scene.titleEn || scene.title)}</span>}
                  {round.genre && (
                    <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full font-medium">
                      {gLabel(round.genre)}
                    </span>
                  )}
                </div>
              </div>
              {castings.map(([roleKey, casting]) => {
                const castPlayer = gameState.players?.[casting.playerId]
                return (
                  <div key={roleKey} className="flex items-center gap-2 py-1.5 border-b last:border-0">
                    <span className="font-bold text-purple-600 text-xs w-5 shrink-0">{roleKey}</span>
                    <span className="text-xs font-medium flex-1">{castPlayer?.name ?? '?'}</span>
                    <span className="text-xs text-gray-400">
                      {casting.bidAmount > 0 ? t('tokens', { n: casting.bidAmount }) : '—'}
                    </span>
                  </div>
                )
              })}
            </div>
          )
        })}

        <button
          onClick={onLeave}
          className="mt-4 w-full py-3 border rounded-xl text-gray-500 text-sm"
        >
          {t('leaveRoom')}
        </button>
      </div>
    )
  }

  // 猜身份
  if (!submitted) {
    return (
      <div className="min-h-screen p-6 pb-36">
        <h2 className="text-xl font-bold text-purple-700 mb-2">{t('guessIdentities')}</h2>
        <p className="text-sm text-gray-400 mb-6">{t('guessSubtitle')}</p>
        {otherPlayers.map(player => (
          <div key={player.id} className="mb-4">
            <div className="flex items-baseline justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">{t('guessFor', { name: player.name })}</p>
              <span className="text-xs text-gray-400">{t('currentScorePts')} <span className="font-semibold text-purple-600">{player.currentScore ?? 0}</span>{t('currentScoreSuffix') ? ' ' + t('currentScoreSuffix') : ''}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {IDENTITY_CARDS.map(card => (
                <button
                  key={card.id}
                  onClick={() => setMyGuesses({ ...myGuesses, [player.id]: card.id })}
                  className={`p-2.5 border rounded-xl text-left text-sm transition-all ${
                    myGuesses[player.id] === card.id
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200'
                  }`}
                >
                  <p className="font-medium">{isZh ? card.name : card.nameEn}</p>
                  <p className="text-xs text-gray-400">{isZh ? card.nameEn : card.name}</p>
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="fixed bottom-0 left-0 right-0 px-4 pt-4 bg-white border-t" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <button
            onClick={handleSubmit}
            disabled={Object.keys(myGuesses).length !== otherPlayers.length}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium disabled:opacity-40"
          >
            {t('submitGuesses')}
          </button>
        </div>
      </div>
    )
  }

  // 等待其他人提交
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="text-4xl mb-4">🔐</div>
      <p className="text-lg font-medium text-gray-700 mb-2">{t('submittedGuesses')}</p>
      <p className="text-sm text-gray-400 mb-6">
        {t('nSubmitted', { voted: submittedCount, total: players.length })}
      </p>
      <div className="w-full max-w-sm flex flex-col gap-2">
        {players.map(p => (
          <div key={p.id} className="flex items-center gap-3 px-4 py-3 bg-white border rounded-xl">
            <span className="text-sm font-medium">{p.name}</span>
            <span className="ml-auto">{guesses[p.id] ? '✅' : '⏳'}</span>
          </div>
        ))}
      </div>
      {isCreator && submittedCount === players.length && (
        <button
          onClick={handleReveal}
          className="mt-6 w-full max-w-sm py-3 bg-purple-600 text-white rounded-xl font-medium"
        >
          {t('revealResults')}
        </button>
      )}
    </div>
  )
}