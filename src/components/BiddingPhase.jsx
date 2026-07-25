import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { SCENE_CARDS, MISSION_CARDS, GENRE_NAMES, SCENE_TYPE_NAMES, POSITION_NAMES, GENDER_NAMES, ALIGNMENT_LABELS } from '../lib/gameData'
import { calcRoundScore, filterMissionsForRole } from '../lib/gameLogic'
import { IDENTITY_CARDS } from '../lib/gameData'

export default function BiddingPhase({ roomCode, playerId, gameState, isHost, currentRound }) {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const gLabel = (g) => isZh ? g : (GENRE_NAMES[g] || g)
  const stLabel = (type) => isZh ? type : (SCENE_TYPE_NAMES[type] || type)

  const me = gameState.players?.[playerId]
  const players = Object.values(gameState.players || {})
  const roundData = gameState.rounds?.[currentRound] || {}
  const genre = roundData.genre || roundData.directorGenre || ''
  const castings = roundData.castings || {}
  const playedCards = roundData.playedCards || {}

  const [selectedScene, setSelectedScene] = useState(roundData.sceneCardId || null)
  const sceneSet = !!roundData.sceneCardId

  const scene = SCENE_CARDS.find(s => s.id === (roundData.sceneCardId || selectedScene))
  const roles = scene?.roles || []
  const currentRoleIndex = roles.findIndex(r => !castings[r.key])
  const currentRole = roles[currentRoleIndex]
  const allCast = roles.length > 0 && roles.every(r => castings[r.key])

  const [winnerInput, setWinnerInput] = useState('')
  const [tokensInput, setTokensInput] = useState('')
  const [randomPicked, setRandomPicked] = useState(null)

  function handleRandomPick() {
    if (players.length === 0) return
    const picked = players[Math.floor(Math.random() * players.length)]
    setRandomPicked(picked.id)
    setWinnerInput(picked.id)
    setTimeout(() => setRandomPicked(null), 1200)
  }

  const myMissions = me?.missionCards || []
  const [showMissionPicker, setShowMissionPicker] = useState(false)
  const [expandedInfo, setExpandedInfo] = useState(null)
  const [pendingPlay, setPendingPlay] = useState(null)

  const [scoreBanner, setScoreBanner] = useState(null)
  const seenCastings = useRef(
    new Set(Object.entries(castings).filter(([, c]) => c.playerId === playerId).map(([k]) => k))
  )
  const bannerTimer = useRef(null)
  useEffect(() => {
    for (const [roleKey, casting] of Object.entries(castings)) {
      if (casting.playerId === playerId && !seenCastings.current.has(roleKey)) {
        seenCastings.current.add(roleKey)
        if (bannerTimer.current) clearTimeout(bannerTimer.current)
        setScoreBanner({ points: casting.scoreAdded ?? 0, roleKey })
        bannerTimer.current = setTimeout(() => setScoreBanner(null), 3000)
        break
      }
    }
  }, [castings, playerId])

  async function handleSetScene() {
    if (!selectedScene) return
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/sceneCardId`]: selectedScene,
    })
  }

  async function handleRecordCasting() {
    if (!winnerInput) return
    const amount = parseInt(tokensInput) || 0
    const winner = gameState.players?.[winnerInput]
    if (!winner) return

    const role = currentRole
    const myIdentity = IDENTITY_CARDS.find(c => c.id === winner.identityCard)

    // Collect this winner's played hidden mission card IDs for this round
    const allWinnerCards = Object.values(playedCards)
      .filter(c => c.playerId === winnerInput && c.cardId)
    const winnerMissions = filterMissionsForRole(allWinnerCards, role.key)

    const roundScore = myIdentity
      ? calcRoundScore(myIdentity.id, genre, { ...role, sceneType: scene?.type }, winnerMissions)
      : 0

    const alreadyPlayed = Object.values(castings).some(c => c.playerId === winnerInput)
    const bonus = alreadyPlayed ? 0 : 1

    // Role Hoarder: +2 if this is the winner's 2nd role (exactly) in a non-solo scene
    const existingRoleCount = Object.values(castings).filter(c => c.playerId === winnerInput).length
    const hoarderBonus =
      winnerMissions.includes('role-hoarder') &&
      existingRoleCount === 1 &&
      scene?.type !== '独角戏'
        ? 2 : 0

    // Held mission bonuses (real-time portion — spotlight and director skipped until final scoring)
    const winnerAllMissions = (winner.missionCards || []).map(id => id.replace(/-\d+$/, ''))
    let heldBonus = 0
    if (winnerAllMissions.includes('villain-expert') && role.alignment === '邪') heldBonus += 1
    if (winnerAllMissions.includes('hero-expert') && role.alignment === '正') heldBonus += 1
    if (winnerAllMissions.includes('on-screen-couple') && role.cp) heldBonus += 1
    if (winnerAllMissions.includes('genre-enthusiast')) {
      // +0.5 only the first time this player performs in this genre (across all rounds)
      const alreadyInGenre =
        alreadyPlayed || // already has a role this round → same genre, already counted
        Object.entries(gameState.rounds || {}).some(([roundNum, round]) =>
          parseInt(roundNum) !== currentRound &&
          round.genre === genre &&
          Object.values(round.castings || {}).some(c => c.playerId === winnerInput)
        )
      if (!alreadyInGenre) heldBonus += 0.5
    }

    const totalAdded = roundScore + bonus + hoarderBonus + heldBonus
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/castings/${role.key}`]: {
        playerId: winnerInput,
        bidAmount: amount,
        position: role.position,
        gender: role.gender,
        alignment: role.alignment,
        cp: role.cp || false,
        scoreAdded: totalAdded,
      },
      [`games/${roomCode}/players/${winnerInput}/bidTokens`]:
        (winner.bidTokens ?? 50) - amount,
      [`games/${roomCode}/players/${winnerInput}/currentScore`]:
        (winner.currentScore ?? 0) + totalAdded,
    })
    setWinnerInput('')
    setTokensInput('')
  }

  async function handleUndoCasting(roleKey) {
    const casting = castings[roleKey]
    if (!casting) return
    const winner = gameState.players?.[casting.playerId]
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/castings/${roleKey}`]: null,
      [`games/${roomCode}/players/${casting.playerId}/bidTokens`]:
        (winner?.bidTokens ?? 0) + casting.bidAmount,
      [`games/${roomCode}/players/${casting.playerId}/currentScore`]:
        (winner?.currentScore ?? 0) - (casting.scoreAdded || 0),
    })
  }

  async function handlePlayMission(instanceId) {
    const baseId = instanceId.replace(/-\d+$/, '')
    const card = MISSION_CARDS.find(m => m.id === baseId)
    if (!card) return
    const ts = Date.now()

    if (card.type === 'open') {
      if (baseId === 'rewrite') {
        await update(ref(db), {
          [`games/${roomCode}/rounds/${currentRound}/playedCards/${ts}`]: {
            playerId, revealed: true, cardId: baseId, instanceId,
          },
          [`games/${roomCode}/rounds/${currentRound}/sceneCardId`]: null,
          [`games/${roomCode}/rounds/${currentRound}/castings`]: null,
        })
        setSelectedScene(null)
      }
    } else {
      await update(ref(db), {
        [`games/${roomCode}/rounds/${currentRound}/playedCards/${ts}`]: {
          playerId, revealed: false, cardId: baseId, instanceId, roleKey: currentRole?.key,
        },
      })
    }
    setShowMissionPicker(false)
  }

  async function handleEndRound() {
    await update(ref(db), {
      [`games/${roomCode}/meta/roundPhase`]: 'roundEnd',
    })
  }

  const alignmentStyle = {
    '正': 'text-green-600 bg-green-50 border-green-200',
    '邪': 'text-red-600 bg-red-50 border-red-200',
    '灰': 'text-gray-500 bg-gray-50 border-gray-200',
  }
  const alignmentLabel = isZh
    ? { '正': '正派', '邪': '反派', '灰': '灰色' }
    : ALIGNMENT_LABELS
  const positionStyle = {
    '主角': 'text-purple-600 bg-purple-50 border-purple-200',
    '配角': 'text-gray-500 bg-gray-50 border-gray-200',
  }

  // Collect all instanceIds this player has ever played across all rounds
  const usedInstanceIds = new Set(
    Object.values(gameState.rounds || {}).flatMap(round =>
      Object.values(round.playedCards || {})
        .filter(c => c.playerId === playerId && c.instanceId)
        .map(c => c.instanceId)
    )
  )

  const playableMissions = myMissions.filter(instanceId => {
    const baseId = instanceId.replace(/-\d+$/, '')
    const card = MISSION_CARDS.find(m => m.id === baseId)
    // rewrite and director are voting-phase only cards
    return card && card.type !== 'held' && baseId !== 'rewrite' && baseId !== 'director'
  })

  const heldMissions = myMissions.filter(instanceId => {
    const baseId = instanceId.replace(/-\d+$/, '')
    const card = MISSION_CARDS.find(m => m.id === baseId)
    return card?.type === 'held'
  })

  const votingOnlyMissions = myMissions.filter(instanceId => {
    const baseId = instanceId.replace(/-\d+$/, '')
    return baseId === 'rewrite' || baseId === 'director'
  })

  return (
    <div className="flex flex-col gap-4">

      {/* Score banner */}
      {scoreBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="bg-purple-600 text-white rounded-3xl px-10 py-6 text-center shadow-2xl">
            <p className="text-xs font-medium opacity-70 mb-1">
              {isZh ? `角色 ${scoreBanner.roleKey}` : `Role ${scoreBanner.roleKey}`}
            </p>
            <p className="text-5xl font-bold tracking-tight">
              {scoreBanner.points >= 0 ? '+' : ''}{scoreBanner.points}
            </p>
            <p className="text-xs opacity-70 mt-1">{isZh ? '分' : 'pts'}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-700">{t('biddingPhase')}</h2>
        {genre && (
          <span className="text-sm font-semibold text-white bg-purple-600 px-3 py-1 rounded-full">
            🎬 {gLabel(genre)}
          </span>
        )}
      </div>

      {/* Rewrite fallback: host re-picks scene */}
      {isHost && !sceneSet && (
        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">{t('reselectScene')}</p>
          <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto">
            {SCENE_CARDS.map(card => (
              <button
                key={card.id}
                onClick={() => setSelectedScene(card.id)}
                className={`p-3 rounded-xl border text-left text-sm transition-all ${
                  selectedScene === card.id ? 'border-purple-500 bg-purple-50' : 'border-gray-200'
                }`}
              >
                <span className="font-medium">{isZh ? card.title : (card.titleEn || card.title)}</span>
                <span className="text-xs text-gray-400 ml-2">{stLabel(card.type)}</span>
              </button>
            ))}
          </div>
          <button
            onClick={handleSetScene}
            disabled={!selectedScene}
            className="w-full mt-3 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium disabled:opacity-40"
          >
            {t('confirmScene')}
          </button>
        </div>
      )}

      {!isHost && !sceneSet && (
        <div className="text-center py-8 text-gray-400 text-sm">
          {t('waitingForScene')}
        </div>
      )}

      {/* Scene card with role details */}
      {sceneSet && scene && (
        <div className="bg-white border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-gray-800">{isZh ? scene.title : (scene.titleEn || scene.title)}</p>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{stLabel(scene.type)}</span>
          </div>
          <div className="flex flex-col gap-2">
            {roles.map(role => {
              const casting = castings[role.key]
              const castPlayer = casting ? gameState.players?.[casting.playerId] : null
              const isCurrentRole = !casting && role.key === currentRole?.key
              return (
                <div
                  key={role.key}
                  className={`p-2.5 rounded-xl border text-sm ${
                    isCurrentRole
                      ? 'border-purple-300 bg-purple-50'
                      : casting
                      ? 'border-gray-100 bg-gray-50'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-purple-600 w-5 shrink-0">{role.key}</span>
                    <div className="flex flex-wrap gap-1 flex-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${positionStyle[role.position]}`}>
                        {isZh ? role.position : (POSITION_NAMES[role.position] || role.position)}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-gray-600">
                        {isZh ? role.gender : (GENDER_NAMES[role.gender] || role.gender)}
                      </span>
                      <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${alignmentStyle[role.alignment]}`}>
                        {alignmentLabel[role.alignment]}
                      </span>
                      {role.cp && (
                        <span className="text-xs px-1.5 py-0.5 rounded border border-pink-200 bg-pink-50 text-pink-500">
                          ❤ CP
                        </span>
                      )}
                    </div>
                    {casting ? (
                      <div className="flex items-center gap-1 ml-auto shrink-0">
                        <span className="font-medium text-teal-600 text-xs">
                          {castPlayer?.name} ({t('tokens', { n: casting.bidAmount })})
                        </span>
                        {isHost && (
                          <button
                            onClick={() => handleUndoCasting(role.key)}
                            className="flex items-center justify-center w-8 h-8 text-xs text-gray-300 hover:text-red-400"
                            title="撤销"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ) : isCurrentRole ? (
                      <span className="ml-auto text-xs text-purple-500 shrink-0">{t('biddingInProgress')}</span>
                    ) : (
                      <span className="ml-auto text-xs text-gray-300 shrink-0">{t('awaitingBid')}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Host records bidding result */}
      {isHost && sceneSet && currentRole && !allCast && (
        <div className="bg-white border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-700">
              {t('recordBidResult', { role: currentRole.key })}
            </p>
            <button
              onClick={handleRandomPick}
              className="text-xs text-purple-500 border border-purple-200 bg-purple-50 px-2.5 py-1 rounded-lg"
            >
              🎲 {isZh ? '随机选人' : 'Pick randomly'}
            </button>
          </div>
          <div className="flex flex-col gap-2 mb-3">
            {players.map(p => (
              <button
                key={p.id}
                onClick={() => setWinnerInput(p.id)}
                className={`flex items-center justify-between px-3 py-2.5 border rounded-xl text-sm transition-all ${
                  randomPicked === p.id
                    ? 'border-purple-400 bg-purple-50 scale-[1.02]'
                    : winnerInput === p.id
                    ? 'border-teal-500 bg-teal-50'
                    : 'border-gray-200'
                }`}
              >
                <span className="font-medium">{p.name}</span>
              </button>
            ))}
          </div>
          {winnerInput && (
            <>
              <div className="mb-3">
                <p className="text-xs text-gray-400 mb-1">{t('tokensSpent')}</p>
                <input
                  type="number"
                  min="0"
                  value={tokensInput}
                  onChange={e => setTokensInput(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-base outline-none focus:border-purple-400"
                  placeholder="0"
                />
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 mb-3">
                {t('confirmMissionFirst')}
              </div>
            </>
          )}
          <button
            onClick={handleRecordCasting}
            disabled={!winnerInput}
            className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium disabled:opacity-40"
          >
            {t('confirm')}
          </button>
        </div>
      )}

      {/* Mission cards */}
      {sceneSet && (
        <div>
          <button
            onClick={() => setShowMissionPicker(!showMissionPicker)}
            className="w-full py-2.5 border border-dashed border-gray-300 rounded-xl text-sm text-gray-500"
          >
            {t('playMissionCard')}
          </button>
          {showMissionPicker && (
            <div className="mt-2 bg-white border rounded-xl p-3 flex flex-col gap-1.5">
              {playableMissions.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-2">{t('noPlayableMissions')}</p>
              )}
              {playableMissions.map(instanceId => {
                const baseId = instanceId.replace(/-\d+$/, '')
                const card = MISSION_CARDS.find(m => m.id === baseId)
                if (!card) return null
                const used = usedInstanceIds.has(instanceId)
                const infoKey = `play-${instanceId}`
                return (
                  <div key={instanceId} className={`border rounded-xl text-sm transition-all ${used ? 'opacity-40 bg-gray-50' : ''}`}>
                    <div className="flex items-center gap-2 p-2.5">
                      <button
                        onClick={() => !used && setPendingPlay(instanceId)}
                        disabled={used}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium">{isZh ? card.name : card.nameEn}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${
                            card.type === 'open' ? 'bg-orange-50 text-orange-600' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {card.type === 'open' ? t('missionOpen') : t('missionHidden')}
                          </span>
                          {used && <span className="text-xs text-gray-400">{t('missionUsed')}</span>}
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{isZh ? card.nameEn : card.name}</p>
                      </button>
                      <button
                        onClick={() => setExpandedInfo(expandedInfo === infoKey ? null : infoKey)}
                        className="w-9 h-9 rounded-full bg-gray-100 text-gray-400 text-xs flex items-center justify-center shrink-0 hover:bg-gray-200"
                      >ⓘ</button>
                    </div>
                    {expandedInfo === infoKey && (
                      <p className="px-2.5 pb-2.5 text-xs text-gray-500 border-t border-gray-100 pt-2">
                        {isZh ? card.effectZh : card.effectEn}
                      </p>
                    )}
                  </div>
                )
              })}

              {heldMissions.length > 0 && (
                <div className="mt-1 pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-1.5">{t('heldMissionsLabel')}</p>
                  {heldMissions.map(instanceId => {
                    const baseId = instanceId.replace(/-\d+$/, '')
                    const card = MISSION_CARDS.find(m => m.id === baseId)
                    if (!card) return null
                    const infoKey = `held-${instanceId}`
                    return (
                      <div key={instanceId} className="border border-gray-100 rounded-xl text-sm bg-gray-50 opacity-70">
                        <div className="flex items-center gap-2 p-2.5">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-500">{isZh ? card.name : card.nameEn}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{isZh ? card.nameEn : card.name}</p>
                          </div>
                          <button
                            onClick={() => setExpandedInfo(expandedInfo === infoKey ? null : infoKey)}
                            className="w-9 h-9 rounded-full bg-gray-200 text-gray-400 text-xs flex items-center justify-center shrink-0 hover:bg-gray-300"
                          >ⓘ</button>
                        </div>
                        {expandedInfo === infoKey && (
                          <p className="px-2.5 pb-2.5 text-xs text-gray-500 border-t border-gray-100 pt-2">
                            {isZh ? card.effectZh : card.effectEn}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {votingOnlyMissions.length > 0 && (
                <div className="mt-1 pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-1.5">{t('votingOnlyLabel')}</p>
                  {votingOnlyMissions.map(instanceId => {
                    const baseId = instanceId.replace(/-\d+$/, '')
                    const card = MISSION_CARDS.find(m => m.id === baseId)
                    if (!card) return null
                    const used = usedInstanceIds.has(instanceId)
                    const infoKey = `voting-${instanceId}`
                    return (
                      <div key={instanceId} className={`border border-gray-100 rounded-xl text-sm bg-gray-50 ${used ? 'opacity-40' : 'opacity-60'}`}>
                        <div className="flex items-center gap-2 p-2.5">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-medium text-gray-500">{isZh ? card.name : card.nameEn}</p>
                              {used && <span className="text-xs text-gray-400">{t('missionUsed')}</span>}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">{isZh ? card.nameEn : card.name}</p>
                          </div>
                          <button
                            onClick={() => setExpandedInfo(expandedInfo === infoKey ? null : infoKey)}
                            className="w-9 h-9 rounded-full bg-gray-200 text-gray-400 text-xs flex items-center justify-center shrink-0 hover:bg-gray-300"
                          >ⓘ</button>
                        </div>
                        {expandedInfo === infoKey && (
                          <p className="px-2.5 pb-2.5 text-xs text-gray-500 border-t border-gray-100 pt-2">
                            {isZh ? card.effectZh : card.effectEn}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Play confirmation modal */}
          {pendingPlay && (() => {
            const baseId = pendingPlay.replace(/-\d+$/, '')
            const card = MISSION_CARDS.find(m => m.id === baseId)
            if (!card) return null
            return (
              <div className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center px-4 pt-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
                <div className="bg-white rounded-2xl w-full max-w-sm p-5">
                  <p className="text-sm font-semibold text-gray-800 mb-0.5">{isZh ? card.name : card.nameEn}</p>
                  <p className="text-xs text-gray-400 mb-3">{isZh ? card.nameEn : card.name}</p>
                  <p className="text-xs text-gray-600 bg-gray-50 rounded-xl px-3 py-2.5 mb-4">
                    {isZh ? card.effectZh : card.effectEn}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPendingPlay(null)}
                      className="flex-1 py-2.5 border rounded-xl text-sm text-gray-500"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      onClick={() => { handlePlayMission(pendingPlay); setPendingPlay(null) }}
                      className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium"
                    >
                      {t('confirm')}
                    </button>
                  </div>
                </div>
              </div>
            )
          })()}

          {Object.values(playedCards).length > 0 && (
            <div className="mt-2">
              {Object.values(playedCards).map((c, i) => {
                const pName = gameState.players?.[c.playerId]?.name
                return (
                  <p key={i} className="text-xs text-gray-400 text-center py-1">
                    {t('playedCard', { name: pName })}
                    {c.revealed && c.cardId && (
                      <span className="text-orange-500 ml-1">
                        {(() => { const mc = MISSION_CARDS.find(m => m.id === c.cardId); return mc ? `(${isZh ? mc.name : mc.nameEn})` : '' })()}
                      </span>
                    )}
                  </p>
                )
              })}
            </div>
          )}
        </div>
      )}

      {isHost && allCast && (
        <button
          onClick={handleEndRound}
          className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium"
        >
          {t('endRound')}
        </button>
      )}
    </div>
  )
}
