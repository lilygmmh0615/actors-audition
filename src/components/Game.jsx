import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { IDENTITY_CARDS, GENRE_NAMES, POSITION_NAMES, GENDER_NAMES } from '../lib/gameData'
import VotingPhase from './VotingPhase'
import BiddingPhase from './BiddingPhase'
import RoundEnd from './RoundEnd'

export default function Game({ roomCode, playerId, gameState }) {
  const { i18n } = useTranslation()
  const isZh = i18n.language === 'zh'

  const meta = gameState.meta
  const players = Object.values(gameState.players || {})
  const me = gameState.players?.[playerId]
  const currentRound = meta.currentRound || 1
  const totalRounds = meta.totalRounds || 10
  const roundPhase = meta.roundPhase || 'voting'
  // 本轮主持人
  const hostOrder = meta.hostOrder || []
  const hostIndex = (currentRound - 1) % hostOrder.length
  const currentHostId = hostOrder[hostIndex]
  const currentHostName = gameState.players?.[currentHostId]?.name || ''
  const isHost = currentHostId === playerId
  const isCreator = meta.creatorId === playerId

  // 我的身份牌
  const myIdentity = IDENTITY_CARDS.find(c => c.id === me?.identityCard)

  const [confirmReset, setConfirmReset] = useState(false)

  async function handleResetGame() {
    if (!confirmReset) {
      setConfirmReset(true)
      setTimeout(() => setConfirmReset(false), 3000)
      return
    }
    const updates = {
      [`games/${roomCode}/rounds`]: null,
      [`games/${roomCode}/meta/currentRound`]: null,
      [`games/${roomCode}/meta/roundPhase`]: null,
      [`games/${roomCode}/meta/phase`]: 'lobby',
    }
    for (const player of Object.values(gameState.players || {})) {
      updates[`games/${roomCode}/players/${player.id}/currentScore`] = 0
      updates[`games/${roomCode}/players/${player.id}/bidTokens`] = 50
      updates[`games/${roomCode}/players/${player.id}/validVotes`] = 5
      updates[`games/${roomCode}/players/${player.id}/setupDone`] = null
      updates[`games/${roomCode}/players/${player.id}/identityCard`] = null
      updates[`games/${roomCode}/players/${player.id}/missionCards`] = null
    }
    await update(ref(db), updates)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部状态栏 */}
      <div className="bg-white border-b pl-4 pr-28 py-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-400">
            {isZh ? `第 ${currentRound} 轮` : `Round ${currentRound}`}
            <span className="mx-1">·</span>
            <span className="text-gray-300">/ {totalRounds}</span>
          </p>
          <p className="text-xs text-purple-600 font-medium mt-0.5">
            {isZh ? `主持人：${currentHostName}` : `Host: ${currentHostName}`}
            {isHost && (
              <span className="ml-1 text-orange-500">
                ({isZh ? '你' : 'you'})
              </span>
            )}
          </p>
        </div>
        <div className="text-right flex flex-col items-end gap-1">
          {isCreator && (
            <button
              onClick={handleResetGame}
              className={`text-xs px-2 py-0.5 rounded transition-all ${
                confirmReset
                  ? 'bg-red-500 text-white'
                  : 'text-gray-300 hover:text-red-400'
              }`}
            >
              {confirmReset ? (isZh ? '确认重置?' : 'Confirm reset?') : (isZh ? '重置游戏' : 'Reset')}
            </button>
          )}
        </div>
      </div>

      {/* 我的身份牌 + 状态 */}
      {myIdentity && (
        <div className="mx-4 mt-3 p-3 bg-purple-50 border border-purple-100 rounded-xl">
          <p className="text-xs text-purple-400 mb-1">
            {isZh ? '我的身份' : 'My identity'}
          </p>
          <div className="flex items-center gap-2 mb-2">
            <p className="text-sm font-semibold text-purple-700">{myIdentity.name}</p>
            <p className="text-xs text-purple-400">{myIdentity.nameEn}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {myIdentity.genres.map(g => (
              <span key={g} className="text-xs bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded font-medium">
                {isZh ? g : (GENRE_NAMES[g] || g)}
              </span>
            ))}
            <span className="text-xs bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded font-medium">
              {isZh ? myIdentity.role : (POSITION_NAMES[myIdentity.role] || myIdentity.role)}
            </span>
            <span className="text-xs bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded font-medium">
              {isZh
                ? (myIdentity.gender === '无' ? '无性别限制' : myIdentity.gender)
                : (GENDER_NAMES[myIdentity.gender] || myIdentity.gender)}
            </span>
          </div>
          <div className="flex gap-3 pt-2 border-t border-purple-100">
            <div className="text-center flex-1">
              <p className="text-xs text-purple-300 mb-0.5">{isZh ? '当前得分' : 'Score'}</p>
              <p className="text-base font-bold text-purple-700">{me?.currentScore ?? 0}</p>
            </div>
            <div className="text-center flex-1">
              <p className="text-xs text-purple-300 mb-0.5">{isZh ? '有效票' : 'Votes'}</p>
              <p className="text-base font-bold text-purple-700">{me?.validVotes ?? 5}</p>
            </div>
            <div className="text-center flex-1">
              <p className="text-xs text-purple-300 mb-0.5">{isZh ? '筹码' : 'Bids'}</p>
              <p className="text-base font-bold text-purple-700">{me?.bidTokens ?? 50}</p>
            </div>
          </div>
        </div>
      )}

      {/* 当前阶段 */}
      <div className="p-4 pb-32">
        {roundPhase === 'voting' && (
          <VotingPhase
            roomCode={roomCode}
            playerId={playerId}
            gameState={gameState}
            isHost={isHost}
            currentRound={currentRound}
          />
        )}
        {roundPhase === 'bidding' && (
          <BiddingPhase
            roomCode={roomCode}
            playerId={playerId}
            gameState={gameState}
            isHost={isHost}
            currentRound={currentRound}
          />
        )}
        {roundPhase === 'roundEnd' && (
          <RoundEnd
            roomCode={roomCode}
            playerId={playerId}
            gameState={gameState}
            isHost={isHost}
            currentRound={currentRound}
            totalRounds={totalRounds}
          />
        )}
      </div>

    </div>
  )
}