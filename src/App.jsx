import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ref, onValue, update } from 'firebase/database'
import { db } from './lib/firebase'
import Home from './components/Home'
import Lobby from './components/Lobby'
import Setup from './components/Setup'
import Game from './components/Game'
import FinalScoring from './components/FinalScoring'

export default function App() {
  const { i18n } = useTranslation()
  const [screen, setScreen] = useState('home') 
  // home | lobby | setup | game | finalScoring

  // 从localStorage恢复会话
  const [roomCode, setRoomCode] = useState(() => localStorage.getItem('roomCode') || null)
  const [playerId, setPlayerId] = useState(() => {
    let id = localStorage.getItem('playerId')
    if (!id) {
      id = Math.random().toString(36).slice(2, 10)
      localStorage.setItem('playerId', id)
    }
    return id
  })
  const [gameState, setGameState] = useState(null)

  // 监听游戏状态
  useEffect(() => {
    if (!roomCode) return
    const gameRef = ref(db, `games/${roomCode}`)
    const unsub = onValue(gameRef, (snap) => {
      const data = snap.val()
      if (!data) return
      setGameState(data)
      // 根据游戏阶段自动跳转
      if (data.meta?.phase === 'lobby') setScreen('lobby')
      if (data.meta?.phase === 'setup') {
        setScreen('setup')
        const players = Object.values(data.players || {})
        const allDone = players.length > 0 && players.every(p => p.setupDone)
        if (allDone && data.meta.creatorId === playerId) {
          // 只让房主来推进阶段，避免竞态
          update(ref(db), { [`games/${roomCode}/meta/phase`]: 'game' })
      }
      }
      if (data.meta?.phase === 'game') setScreen('game')
      if (data.meta?.phase === 'finalScoring') setScreen('finalScoring')
    })
    return () => unsub()
  }, [roomCode])

  function handleJoinRoom(code, name) {
    setRoomCode(code)
    localStorage.setItem('roomCode', code)
    localStorage.setItem('playerName', name)
  }

  function handleLeaveRoom() {
    setRoomCode(null)
    setGameState(null)
    localStorage.removeItem('roomCode')
    setScreen('home')
  }

  const lang = i18n.language

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 语言切换 */}
      <div className="fixed top-3 right-3 z-50 flex gap-1" style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <button
          onClick={() => i18n.changeLanguage('zh')}
          className={`min-w-[40px] px-3 py-2 text-sm rounded-lg ${lang === 'zh' ? 'bg-purple-600 text-white' : 'bg-white text-gray-500 border shadow-sm'}`}
        >中</button>
        <button
          onClick={() => i18n.changeLanguage('en')}
          className={`min-w-[40px] px-3 py-2 text-sm rounded-lg ${lang === 'en' ? 'bg-purple-600 text-white' : 'bg-white text-gray-500 border shadow-sm'}`}
        >EN</button>
      </div>

      {screen === 'home' && (
        <Home
          playerId={playerId}
          onJoin={handleJoinRoom}
        />
      )}
      {screen === 'lobby' && gameState && (
        <Lobby
          roomCode={roomCode}
          playerId={playerId}
          gameState={gameState}
          onLeave={handleLeaveRoom}
        />
      )}
      {screen === 'setup' && gameState && (
        <Setup
          roomCode={roomCode}
          playerId={playerId}
          gameState={gameState}
        />
      )}
      {screen === 'game' && gameState && (
        <Game
          roomCode={roomCode}
          playerId={playerId}
          gameState={gameState}
        />
      )}
      {screen === 'finalScoring' && gameState && (
        <FinalScoring
          roomCode={roomCode}
          playerId={playerId}
          gameState={gameState}
          onLeave={handleLeaveRoom}
        />
      )}
    </div>
  )
}