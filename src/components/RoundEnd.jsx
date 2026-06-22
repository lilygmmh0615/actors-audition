import { useTranslation } from 'react-i18next'
import { ref, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { SCENE_CARDS, GENRE_NAMES } from '../lib/gameData'

export default function RoundEnd({ roomCode, playerId, gameState, isHost, currentRound, totalRounds }) {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const gLabel = (g) => isZh ? g : (GENRE_NAMES[g] || g)

  const roundData = gameState.rounds?.[currentRound] || {}
  const scene = SCENE_CARDS.find(s => s.id === roundData.sceneCardId)
  const castings = roundData.castings || {}
  const players = gameState.players || {}

  async function handleNext() {
    if (currentRound >= totalRounds) {
      await update(ref(db), {
        [`games/${roomCode}/meta/phase`]: 'finalScoring',
      })
    } else {
      await update(ref(db), {
        [`games/${roomCode}/meta/currentRound`]: currentRound + 1,
        [`games/${roomCode}/meta/roundPhase`]: 'voting',
      })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-gray-700">
        {t('roundEnd', { n: currentRound })}
      </h2>

      <div className="bg-white border rounded-xl p-4">
        <p className="text-xs text-gray-400 mb-1">{t('genreLabel')}</p>
        <p className="text-lg font-bold text-purple-700 mb-3">{gLabel(roundData.genre)}</p>
        {scene && (
          <>
            <p className="text-xs text-gray-400 mb-1">{t('sceneLabel')}</p>
            <p className="text-sm font-medium text-gray-700 mb-3">{isZh ? scene.title : (scene.titleEn || scene.title)}</p>
          </>
        )}
        <p className="text-xs text-gray-400 mb-2">{t('castLabel')}</p>
        {Object.entries(castings).map(([role, casting]) => {
          const player = players[casting.playerId]
          return (
            <div key={role} className="flex items-center gap-2 py-1.5 border-b last:border-0">
              <span className="font-bold text-purple-600 w-5 text-sm">{role}</span>
              <span className="text-sm font-medium">{player?.name}</span>
              {casting.forced && (
                <span className="text-xs text-orange-500 ml-1">{t('forced')}</span>
              )}
              <span className="ml-auto text-xs text-gray-400">
                {casting.bidAmount > 0 ? t('tokens', { n: casting.bidAmount }) : '—'}
              </span>
            </div>
          )
        })}
      </div>

      {isHost && (
        <button
          onClick={handleNext}
          className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium"
        >
          {currentRound >= totalRounds ? t('enterFinalScoring') : t('startNextRound', { n: currentRound + 1 })}
        </button>
      )}
      {!isHost && (
        <p className="text-center text-sm text-gray-400">{t('waitingHostNextRound')}</p>
      )}
    </div>
  )
}
