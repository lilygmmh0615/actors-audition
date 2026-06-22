import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, update } from 'firebase/database'
import { db } from '../lib/firebase'
import { IDENTITY_CARDS, MISSION_CARDS, GENDER_NAMES } from '../lib/gameData'

// 展开所有任务牌
const ALL_MISSIONS = MISSION_CARDS.flatMap(card =>
  Array.from({ length: card.count }, (_, i) => ({
    ...card,
    instanceId: `${card.id}-${i}`
  }))
)

const TYPE_LABEL = { hidden: '暗出', open: '明出', held: '不打出' }
const TYPE_LABEL_EN = { hidden: 'Play Hidden', open: 'Play Open', held: 'Held' }
const TYPE_COLOR = {
  hidden: 'text-teal-600 bg-teal-50 border-teal-200',
  open: 'text-orange-600 bg-orange-50 border-orange-200',
  held: 'text-amber-600 bg-amber-50 border-amber-200',
}

export default function Setup({ roomCode, playerId, gameState }) {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const me = gameState.players?.[playerId]
  const allPlayers = Object.values(gameState.players || {})

  const [selectedIdentity, setSelectedIdentity] = useState(me?.identityCard || null)
  const [selectedMissions, setSelectedMissions] = useState(me?.missionCards || [])
  const [step, setStep] = useState('identity') // 'identity' | 'missions'
  const [done, setDone] = useState(me?.setupDone || false)

  function toggleMission(instanceId) {
    if (selectedMissions.includes(instanceId)) {
      setSelectedMissions(selectedMissions.filter(m => m !== instanceId))
    } else {
      setSelectedMissions([...selectedMissions, instanceId])
    }
  }

  async function handleConfirm() {
    if (!selectedIdentity || selectedMissions.length < 2) return
    const bidTokens = 50 - Math.max(0, selectedMissions.length - 2) * 5
    const updates = {
      [`games/${roomCode}/players/${playerId}/identityCard`]: selectedIdentity,
      [`games/${roomCode}/players/${playerId}/missionCards`]: selectedMissions,
      [`games/${roomCode}/players/${playerId}/bidTokens`]: bidTokens,
      [`games/${roomCode}/players/${playerId}/setupDone`]: true,
    }
    await update(ref(db), updates)
    setDone(true)
  }

  const setupDoneCount = allPlayers.filter(p => p.setupDone).length

  // 等待其他人完成设置
  if (done) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <div className="text-5xl mb-4">✅</div>
        <p className="text-lg font-medium text-gray-700 mb-2">
          {isZh ? '设置完成！' : 'Setup complete!'}
        </p>
        <p className="text-sm text-gray-400 mb-6">
          {setupDoneCount} / {allPlayers.length} {isZh ? '人已完成' : 'players ready'}
        </p>
        <div className="w-full max-w-sm flex flex-col gap-2">
          {allPlayers.map(p => (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3 bg-white border rounded-xl">
              <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-medium">
                {p.name[0].toUpperCase()}
              </div>
              <span className="text-sm font-medium">{p.name}</span>
              {p.id === playerId && (
                <span className="text-xs text-gray-400">({isZh ? '我' : 'me'})</span>
              )}
              <span className="ml-auto">{p.setupDone ? '✅' : '⏳'}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6 pb-36">

      {/* 步骤指示 */}
      <div className="flex items-center gap-2 mb-6">
        <button
          onClick={() => setStep('identity')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            step === 'identity' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-500'
          }`}
        >
          <span>1</span>
          <span>{isZh ? '身份牌' : 'Identity'}</span>
          {selectedIdentity && <span>✓</span>}
        </button>
        <div className="w-4 h-px bg-gray-200" />
        <button
          onClick={() => selectedIdentity && setStep('missions')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            step === 'missions' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-500'
          }`}
        >
          <span>2</span>
          <span>{isZh ? '任务牌' : 'Missions'}</span>
          {selectedMissions.length >= 2 && <span>✓</span>}
        </button>
      </div>

      {/* Step 1: 选身份牌 */}
      {step === 'identity' && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-3">
            {isZh ? '选择你抽到的身份牌' : 'Select your identity card'}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {IDENTITY_CARDS.map(card => (
              <button
                key={card.id}
                onClick={() => setSelectedIdentity(card.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  selectedIdentity === card.id
                    ? 'border-purple-500 bg-purple-50 ring-1 ring-purple-400'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <p className="font-semibold text-sm text-gray-800">{card.name}</p>
                <p className="text-xs text-gray-400 mb-1">{card.nameEn}</p>
                <p className="text-xs text-purple-500">{card.genres.join(' · ')}</p>
                <div className="flex gap-1 mt-1">
                  <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                    {isZh ? card.gender : (GENDER_NAMES[card.gender] || card.gender)}
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                    {isZh ? card.role : card.role === '主角' ? 'Lead' : 'Supporting'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: 选任务牌 */}
      {step === 'missions' && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-500">
              {isZh ? '至少选2张（超出2张每张扣5筹码）' : 'Pick ≥ 2 cards — each extra costs 5 bids'}
            </h3>
            <span className={`text-sm font-medium ${selectedMissions.length >= 2 ? 'text-teal-600' : 'text-gray-400'}`}>
              {selectedMissions.length >= 2
                ? `${50 - Math.max(0, selectedMissions.length - 2) * 5} ${isZh ? '筹' : 'bids'}`
                : `${selectedMissions.length} / 2+`}
            </span>
          </div>

          {/* 按类型分组显示 */}
          {['hidden', 'open', 'held'].map(type => {
            const cards = ALL_MISSIONS.filter(m => m.type === type)
            return (
              <div key={type} className="mb-4">
                <p className={`text-xs font-medium px-2 py-0.5 rounded-full inline-block mb-2 border ${TYPE_COLOR[type]}`}>
                  {isZh ? TYPE_LABEL[type] : TYPE_LABEL_EN[type]}
                </p>
                <div className="flex flex-col gap-1.5">
                  {cards.map(card => {
                    const isSelected = selectedMissions.includes(card.instanceId)
                    const isDisabled = false
                    return (
                      <button
                        key={card.instanceId}
                        onClick={() => toggleMission(card.instanceId)}
                        disabled={isDisabled}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-teal-500 bg-teal-50'
                            : isDisabled
                            ? 'border-gray-100 bg-gray-50 opacity-40'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium text-sm text-gray-800">{card.name}</span>
                            <span className="text-xs text-gray-400 ml-2">{card.nameEn}</span>
                          </div>
                          {isSelected && <span className="text-teal-500 text-sm">✓</span>}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 底部按钮 */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pt-4 bg-white border-t" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
        {step === 'identity' ? (
          <button
            onClick={() => setStep('missions')}
            disabled={!selectedIdentity}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-medium disabled:opacity-40"
          >
            {isZh ? '下一步：选任务牌' : 'Next: Select Missions'} →
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setStep('identity')}
              className="px-4 py-3 border rounded-xl text-gray-500 text-sm"
            >
              ←
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedMissions.length < 2}
              className="flex-1 py-3 bg-purple-600 text-white rounded-xl font-medium disabled:opacity-40"
            >
              {isZh ? '确认完成' : 'Confirm'} ✓
            </button>
          </div>
        )}
      </div>
    </div>
  )
}