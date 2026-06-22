import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { GENRES, GENRE_NAMES, SCENE_TYPE_NAMES, POSITION_NAMES, GENDER_NAMES, ALIGNMENT_LABELS, SCENE_CARDS, MISSION_CARDS } from '../lib/gameData'

export default function VotingPhase({ roomCode, playerId, gameState, isHost, currentRound }) {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const gLabel = (g) => isZh ? g : (GENRE_NAMES[g] || g)
  const stLabel = (type) => isZh ? type : (SCENE_TYPE_NAMES[type] || type)

  const players = Object.values(gameState.players || {})
  const me = gameState.players?.[playerId]
  const roundData = gameState.rounds?.[currentRound] || {}
  const votes = roundData.votes || {}
  const voteRevealed = roundData.voteRevealed || false
  const voteAttempt = roundData.voteAttempt || 1
  const directorGenre = roundData.directorGenre || null
  const validVotes = me?.validVotes ?? 5

  // Scene selection (first step)
  const [selectedScene, setSelectedScene] = useState(roundData.sceneCardId || null)
  const sceneSet = !!roundData.sceneCardId

  // Genre options — optionsSet derived from Firebase so all clients update live
  const optionsSet = !!roundData.genreOptions
  const [genreOptions, setGenreOptions] = useState(roundData.genreOptions || ['', '', ''])

  // Voting
  const myVote = votes[playerId]
  const hasVoted = myVote !== undefined
  const [selectedOptions, setSelectedOptions] = useState([])

  // Mission cards
  const myMissions = me?.missionCards || []

  // Rewrite card — playable after scene is picked, before genre voting
  const rewriteInstanceId = myMissions.find(id => id.startsWith('rewrite'))
  const rewriteEverUsed = rewriteInstanceId && Object.values(gameState.rounds || {}).some(round =>
    Object.values(round.playedCards || {}).some(c =>
      (c.instanceId === rewriteInstanceId && c.playerId === playerId) ||
      (c.cardId === 'rewrite' && c.playerId === playerId && !c.instanceId)
    )
  )
  const hasRewrite = !!rewriteInstanceId && !rewriteEverUsed

  // Director card
  const directorInstanceId = myMissions.find(id => id.startsWith('director'))
  const directorEverUsed = directorInstanceId && Object.values(gameState.rounds || {}).some(round =>
    Object.values(round.playedCards || {}).some(c =>
      c.instanceId === directorInstanceId ||
      (c.cardId === 'director' && c.playerId === playerId)
    )
  )
  const hasDirector = !!directorInstanceId && !directorEverUsed
  const directorPlayed = roundData.directorPlayed || false
  const [showDirectorPick, setShowDirectorPick] = useState(false)

  // Results state (computed from Firebase data)
  const rTally = roundData.voteTally || {}
  const rOptions = roundData.genreOptions || genreOptions
  // Merge votes by genre name so duplicate genre options count together
  const rGenreTally = {}
  rOptions.forEach((g, i) => { rGenreTally[g] = (rGenreTally[g] || 0) + (rTally[i + 1] || 0) })
  const rMax = Math.max(...Object.values(rGenreTally), 0)
  const rAllAbstain = voteRevealed && rMax === 0
  const rWinnerGenres = Object.keys(rGenreTally).filter(g => rGenreTally[g] === rMax && rMax > 0)
  const rIsTie = rWinnerGenres.length > 1
  const hasGenre = !!roundData.genre
  const needsHostPick = voteRevealed && !hasGenre && !(rAllAbstain && voteAttempt === 1)

  async function handleSetScene() {
    if (!selectedScene) return
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/sceneCardId`]: selectedScene,
    })
  }

  async function handleSetOptions() {
    if (genreOptions.some(g => !g)) return
    const uniqueOptions = [...new Set(genreOptions)]
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/genreOptions`]: uniqueOptions,
      [`games/${roomCode}/rounds/${currentRound}/voteAttempt`]: voteAttempt,
    })
  }

  async function handleRewrite() {
    const ts = Date.now()
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/playedCards/${ts}`]: {
        playerId, revealed: true, cardId: 'rewrite', instanceId: rewriteInstanceId,
      },
      [`games/${roomCode}/rounds/${currentRound}/sceneCardId`]: null,
    })
  }

  async function handleDirector(selectedGenre) {
    const ts = Date.now()
    // Refund valid votes to anyone who already voted (non-abstain)
    const refunds = {}
    players.forEach(p => {
      const pVote = votes[p.id]
      if (Array.isArray(pVote) && pVote.length > 0) {
        refunds[`games/${roomCode}/players/${p.id}/validVotes`] = (p.validVotes ?? 5) + pVote.length
      }
    })
    // Write genre data first, then transition phase — ensures BiddingPhase sees the genre
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/directorGenre`]: selectedGenre,
      [`games/${roomCode}/rounds/${currentRound}/genre`]: selectedGenre,
      [`games/${roomCode}/rounds/${currentRound}/directorPlayed`]: true,
      [`games/${roomCode}/rounds/${currentRound}/playedCards/${ts}`]: {
        playerId, revealed: true, cardId: 'director', instanceId: directorInstanceId,
      },
      ...refunds,
    })
    await update(ref(db), {
      [`games/${roomCode}/meta/roundPhase`]: 'bidding',
    })
    setShowDirectorPick(false)
  }

  async function handleVote() {
    const isAbstain = selectedOptions.length === 0
    const cost = selectedOptions.length
    if (!isAbstain && validVotes < cost) return
    const updates = {
      [`games/${roomCode}/rounds/${currentRound}/votes/${playerId}`]: isAbstain ? false : selectedOptions,
    }
    if (!isAbstain) {
      updates[`games/${roomCode}/players/${playerId}/validVotes`] = validVotes - cost
    }
    await update(ref(db), updates)
  }

  async function handleReveal() {
    const allVoted = players.every(p => votes[p.id] !== undefined)
    if (!allVoted) return

    const tally = { 1: 0, 2: 0, 3: 0 }
    players.forEach(p => {
      const v = votes[p.id] || []
      if (Array.isArray(v)) v.forEach(opt => { tally[opt] = (tally[opt] || 0) + 1 })
    })

    // Merge votes by genre name (duplicate genre options combine)
    const opts = roundData.genreOptions || genreOptions
    const genreTotals = {}
    opts.forEach((g, i) => { genreTotals[g] = (genreTotals[g] || 0) + (tally[i + 1] || 0) })

    const maxVotes = Math.max(...Object.values(genreTotals), 0)
    const allAbstain = maxVotes === 0
    const winnerGenres = Object.keys(genreTotals).filter(g => genreTotals[g] === maxVotes && maxVotes > 0)
    const isClearWinner = winnerGenres.length === 1

    const updates = {
      [`games/${roomCode}/rounds/${currentRound}/voteTally`]: tally,
      [`games/${roomCode}/rounds/${currentRound}/voteRevealed`]: true,
    }
    // Auto-set genre only for an unambiguous winner
    if (!allAbstain && isClearWinner) {
      updates[`games/${roomCode}/rounds/${currentRound}/genre`] = winnerGenres[0]
    }
    await update(ref(db), updates)
  }

  async function handleStartSecondAttempt() {
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/votes`]: null,
      [`games/${roomCode}/rounds/${currentRound}/genreOptions`]: null,
      [`games/${roomCode}/rounds/${currentRound}/voteAttempt`]: 2,
      [`games/${roomCode}/rounds/${currentRound}/voteRevealed`]: false,
    })
    setGenreOptions(['', '', ''])
  }

  async function handlePickGenre(genre) {
    await update(ref(db), {
      [`games/${roomCode}/rounds/${currentRound}/genre`]: genre,
    })
  }

  async function handleStartBidding() {
    await update(ref(db), {
      [`games/${roomCode}/meta/roundPhase`]: 'bidding',
    })
  }

  const votedCount = players.filter(p => votes[p.id] !== undefined).length
  const overVoteLimit = selectedOptions.length > validVotes

  // Director card played — waiting for bidding
  if (directorPlayed && directorGenre) {
    return (
      <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 text-center">
        <p className="text-sm text-orange-600 font-medium mb-1">🎬 {t('directorPlayedBanner')}</p>
        <p className="text-lg font-bold text-orange-700">{gLabel(directorGenre)}</p>
        <p className="text-xs text-gray-400 mt-1">{t('waitingBidding')}</p>
      </div>
    )
  }

  const currentGenreOptions = roundData.genreOptions || genreOptions
  const scene = SCENE_CARDS.find(s => s.id === roundData.sceneCardId)

  const alignmentStyle = { '正': 'text-green-600 bg-green-50 border-green-200', '邪': 'text-red-600 bg-red-50 border-red-200', '灰': 'text-gray-500 bg-gray-50 border-gray-200' }
  const alignmentLabel = isZh
    ? { '正': '正派', '邪': '反派', '灰': '灰色' }
    : ALIGNMENT_LABELS
  const positionStyle = { '主角': 'text-purple-600 bg-purple-50 border-purple-200', '配角': 'text-gray-500 bg-gray-50 border-gray-200' }

  return (
    <div className="flex flex-col gap-4">
      {/* Rewrite card — after scene is picked, before genre voting starts */}
      {sceneSet && !optionsSet && hasRewrite && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <p className="text-xs text-red-600 mb-2">
            {isZh ? '改剧本 — 重新选择情节卡' : 'Rewrite — ' + t('reselectScene')}
          </p>
          <button
            onClick={handleRewrite}
            className="w-full py-2 bg-red-500 text-white rounded-lg text-sm font-medium"
          >
            {t('playRewrite')}
          </button>
        </div>
      )}

      {/* Scene card summary */}
      {sceneSet && scene && (
        <div className="bg-white border rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-800">{isZh ? scene.title : (scene.titleEn || scene.title)}</p>
            <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0 ml-2">{stLabel(scene.type)}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {scene.roles.map(role => (
              <div key={role.key} className="flex items-center gap-1">
                <span className="font-bold text-purple-600 text-xs w-4 shrink-0">{role.key}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${positionStyle[role.position]}`}>{isZh ? role.position : (POSITION_NAMES[role.position] || role.position)}</span>
                <span className="text-xs px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-gray-600">{isZh ? role.gender : (GENDER_NAMES[role.gender] || role.gender)}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${alignmentStyle[role.alignment]}`}>{alignmentLabel[role.alignment]}</span>
                {role.cp && <span className="text-xs px-1.5 py-0.5 rounded border border-pink-200 bg-pink-50 text-pink-500">❤ CP</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {sceneSet && (
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-700">{t('voteForGenreHeader')}</h2>
          {voteAttempt === 2 && (
            <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">
              {t('vote2Badge')}
            </span>
          )}
        </div>
      )}

      {/* Step 1: Host picks scene card */}
      {isHost && !sceneSet && (
        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">{t('selectScene')}</p>
          <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto overscroll-contain">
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

      {/* Director card button — only after 3 options are on the table */}
      {sceneSet && optionsSet && !voteRevealed && hasDirector && !directorPlayed && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
          <p className="text-xs text-orange-600 mb-2">{t('directorHint')}</p>
          <button
            onClick={() => setShowDirectorPick(true)}
            className="w-full py-2 bg-orange-500 text-white rounded-lg text-sm font-medium"
          >
            {t('playDirector')}
          </button>
        </div>
      )}

      {showDirectorPick && (
        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">{t('directorPickTitle')}</p>
          <div className="flex flex-col gap-2">
            {currentGenreOptions.map((g, i) => (
              <button
                key={i}
                onClick={() => handleDirector(g)}
                className="py-3 px-4 border rounded-xl text-sm text-gray-700 hover:bg-orange-50 hover:border-orange-300 flex items-center gap-3"
              >
                <span className="text-gray-400 text-xs shrink-0">{t('optionN', { n: i + 1 })}</span>
                <span className="font-medium">{gLabel(g)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Host enters 3 genre options */}
      {sceneSet && isHost && !optionsSet && !showDirectorPick && (
        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">{t('flipGenreCards')}</p>
          {[0, 1, 2].map(i => (
            <div key={i} className="mb-2">
              <p className="text-xs text-gray-400 mb-1">{t('optionN', { n: i + 1 })}</p>
              <div className="grid grid-cols-4 gap-1">
                {GENRES.map(g => (
                  <button
                    key={g}
                    onClick={() => {
                      const next = [...genreOptions]
                      next[i] = g
                      setGenreOptions(next)
                    }}
                    className={`py-3 text-xs border rounded-lg transition-all ${
                      genreOptions[i] === g
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {gLabel(g)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            onClick={handleSetOptions}
            disabled={genreOptions.some(g => !g)}
            className="w-full mt-2 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium disabled:opacity-40"
          >
            {t('confirmStartVote')}
          </button>
        </div>
      )}

      {sceneSet && !isHost && !optionsSet && (
        <div className="text-center py-8 text-gray-400 text-sm">
          {t('waitingHostFlip')}
        </div>
      )}

      {/* Step 3: Voting */}
      {optionsSet && !voteRevealed && (
        <div className="bg-white border rounded-xl p-4">
          {voteAttempt === 2 && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 mb-3 text-xs text-orange-700">
              {t('vote2Banner')}
            </div>
          )}

          {/* Selection indicator */}
          <div className="flex gap-1.5 flex-wrap items-center min-h-6 mb-3">
            {!hasVoted && selectedOptions.length === 0 && (
              <span className="text-xs text-gray-300">{t('notYetSelected')}</span>
            )}
            {!hasVoted && selectedOptions.map(opt => (
              <span key={opt} className="text-xs bg-blue-100 text-blue-700 font-medium px-2 py-0.5 rounded-full">
                {t('optionN', { n: opt })}
              </span>
            ))}
            {hasVoted && (myVote === false || (Array.isArray(myVote) && myVote.length === 0)) && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{t('abstained')}</span>
            )}
            {hasVoted && Array.isArray(myVote) && myVote.length > 0 && myVote.map(opt => (
              <span key={opt} className="text-xs bg-blue-100 text-blue-700 font-medium px-2 py-0.5 rounded-full">
                {t('optionN', { n: opt })}
              </span>
            ))}
          </div>

          {/* Genre option buttons */}
          <div className="flex flex-col gap-2 mb-2">
            {currentGenreOptions.map((g, i) => (
              <button
                key={i}
                onClick={() => {
                  if (hasVoted) return
                  const opt = i + 1
                  setSelectedOptions(prev =>
                    prev.includes(opt) ? prev.filter(o => o !== opt) : [...prev, opt]
                  )
                }}
                disabled={hasVoted}
                className={`flex items-center justify-between px-4 py-4 rounded-xl border text-sm font-medium transition-all ${
                  selectedOptions.includes(i + 1)
                    ? 'border-2 border-blue-400 bg-blue-50 text-blue-700'
                    : 'border-gray-200 text-gray-700'
                }`}
              >
                <span className="text-gray-400 text-xs mr-2">{t('optionN', { n: i + 1 })}</span>
                <span className="flex-1 text-left">{gLabel(g)}</span>
              </button>
            ))}

            {/* Abstain button */}
            <button
              onClick={() => { if (!hasVoted) setSelectedOptions([]) }}
              disabled={hasVoted}
              className={`px-4 py-3 rounded-xl border text-sm transition-all ${
                !hasVoted && selectedOptions.length === 0
                  ? 'border-amber-300 bg-amber-50 text-amber-700'
                  : 'border-gray-200 text-gray-400'
              }`}
            >
              {t('abstainLabel')}
            </button>
          </div>

          {/* Votes remaining */}
          {!hasVoted && (
            <p className={`text-xs text-center mb-3 ${overVoteLimit ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
              {overVoteLimit
                ? t('votesInsufficient', { left: validVotes, selected: selectedOptions.length })
                : selectedOptions.length > 0
                ? t('votesUsing', { left: validVotes, used: selectedOptions.length })
                : t('validVotesLeft', { n: validVotes })
              }
            </p>
          )}

          {!hasVoted && (
            <button
              onClick={handleVote}
              disabled={overVoteLimit}
              className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium disabled:opacity-40"
            >
              {selectedOptions.length === 0 ? t('abstain') : t('voteBtn', { n: selectedOptions.length })}
            </button>
          )}

          {hasVoted && (
            <p className="text-center text-sm text-gray-400 py-1">{t('voted')}</p>
          )}

          <p className="text-xs text-gray-400 text-center mt-3">
            {t('nVoted', { voted: votedCount, total: players.length })}
          </p>

          {isHost && votedCount === players.length && (
            <button
              onClick={handleReveal}
              className="w-full mt-3 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium"
            >
              {t('revealVotes')}
            </button>
          )}
        </div>
      )}

      {optionsSet && !voteRevealed && hasVoted && votedCount < players.length && (
        <p className="text-center text-sm text-gray-400">
          {t('waitingOthersVote', { voted: votedCount, total: players.length })}
        </p>
      )}

      {/* Step 4: Results */}
      {voteRevealed && (
        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">{t('voteResults')}</p>

          {/* tally grid — 2 or 3 columns depending on unique option count */}
          <div className={`grid ${currentGenreOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-2 mb-4`}>
            {currentGenreOptions.map((g, i) => {
              const mergedCount = rGenreTally[g] || 0
              const isWinner = roundData.genre === g
              const isTiedGenre = rWinnerGenres.includes(g) && rIsTie
              return (
                <div
                  key={i}
                  className={`rounded-xl p-3 text-center ${
                    isWinner
                      ? 'border-2 border-blue-400 bg-blue-50'
                      : isTiedGenre
                      ? 'border border-amber-300 bg-amber-50'
                      : 'border border-gray-100 bg-gray-50'
                  }`}
                >
                  <div className="text-xs text-gray-400 mb-1">{t('optionN', { n: i + 1 })}</div>
                  <div className={`text-3xl font-semibold ${isWinner ? 'text-blue-600' : 'text-gray-700'}`}>
                    {mergedCount}
                  </div>
                  <div className={`text-xs mt-1 font-medium truncate ${isWinner ? 'text-blue-600' : 'text-gray-500'}`}>
                    {gLabel(g)}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Clear winner — auto set */}
          {hasGenre && !rIsTie && !rAllAbstain && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-center mb-3">
              <span className="text-sm font-semibold text-blue-700">🎬 {gLabel(roundData.genre)}</span>
            </div>
          )}

          {/* Genre was manually picked (tie or abstain resolution) */}
          {hasGenre && (rIsTie || rAllAbstain) && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mb-3 relative text-center">
              <span className="text-xs text-blue-400 block mb-0.5">{t('hostRecorded')}</span>
              <span className="text-sm font-semibold text-blue-700">🎬 {gLabel(roundData.genre)}</span>
              {isHost && (
                <button
                  onClick={() => update(ref(db), { [`games/${roomCode}/rounds/${currentRound}/genre`]: null })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-400 underline"
                >
                  {t('undo')}
                </button>
              )}
            </div>
          )}

          {/* Tie — host picks winner */}
          {!hasGenre && rIsTie && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 text-center mb-3">
                {t('tieBanner')}
              </div>
              {isHost ? (
                <div className="flex flex-col gap-1.5 mb-3">
                  <p className="text-xs text-gray-400 mb-1">{t('recordWinnerGenre')}</p>
                  {[...new Set(currentGenreOptions)].map(g => {
                    const isWinner = rWinnerGenres.includes(g)
                    return (
                      <button
                        key={g}
                        onClick={() => handlePickGenre(g)}
                        disabled={!isWinner}
                        className={`py-2.5 border rounded-xl text-sm transition-all ${
                          isWinner
                            ? 'border-amber-300 text-gray-700 hover:bg-amber-50'
                            : 'border-gray-100 text-gray-300 cursor-not-allowed'
                        }`}
                      >
                        {gLabel(g)}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="text-center text-xs text-gray-400 mb-3">{t('waitingHostRecord')}</p>
              )}
            </>
          )}

          {/* All abstain, 1st attempt */}
          {rAllAbstain && voteAttempt === 1 && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 text-center mb-3">
                {t('allAbstainBanner1')}
              </div>
              {isHost ? (
                <button
                  onClick={handleStartSecondAttempt}
                  className="w-full py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium mb-3"
                >
                  {t('startVote2')}
                </button>
              ) : (
                <p className="text-center text-xs text-gray-400 mb-3">{t('waitingHost2ndVote')}</p>
              )}
            </>
          )}

          {/* All abstain, 2nd attempt — host picks */}
          {rAllAbstain && voteAttempt === 2 && !hasGenre && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 text-center mb-3">
                {t('allAbstainBanner2')}
              </div>
              {isHost ? (
                <div className="flex flex-col gap-1.5 mb-3">
                  <p className="text-xs text-gray-400 mb-1">{t('recordLotResult')}</p>
                  {[...new Set(currentGenreOptions)].map(g => (
                    <button
                      key={g}
                      onClick={() => handlePickGenre(g)}
                      className="py-2.5 border border-gray-200 rounded-xl text-sm text-gray-700 hover:bg-gray-50"
                    >
                      {gLabel(g)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-center text-xs text-gray-400 mb-3">{t('waitingHostLot')}</p>
              )}
            </>
          )}

          {/* Proceed to bidding once genre is confirmed */}
          {hasGenre && isHost && (
            <button
              onClick={handleStartBidding}
              className="w-full py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium"
            >
              {t('enterBidding')}
            </button>
          )}
          {hasGenre && !isHost && (
            <p className="text-center text-sm text-gray-400">{t('waitingHostBidding')}</p>
          )}
        </div>
      )}
    </div>
  )
}
