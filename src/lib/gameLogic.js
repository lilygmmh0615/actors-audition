import { IDENTITY_CARDS } from './gameData'

// 计算单轮身份牌得分
export function calcRoundScore(identityId, genre, role, playedMissions = []) {
  const identity = IDENTITY_CARDS.find(c => c.id === identityId)
  if (!identity || !role) return 0

  // 剧型维度基础分
  let genreScore = identity.genres.includes(genre) ? 2 : 0

  // 特定剧型任务牌：匹配时升至+2；若身份牌已匹配该剧型则升至+3（不叠加）
  const genreMissionMap = {
    'retro': '年代', 'comedy-king': '喜剧', 'action-hero': '动作',
    'fright-night': '恐怖', 'scifi-buff': '科幻', 'documentary-buff': '纪录片'
  }
  for (const [missionId, targetGenre] of Object.entries(genreMissionMap)) {
    if (playedMissions.includes(missionId) && genre === targetGenre) {
      genreScore = identity.genres.includes(genre) ? 3 : 2
    }
  }

  // 性别维度（gender-swap 仅对当前角色生效，由调用方筛选后传入）
  const hasGenderSwap = playedMissions.includes('gender-swap')
  const crossGender = role.gender !== identity.gender && identity.gender !== '无'
  let genderScore
  if (identity.gender === '无') {
    genderScore = hasGenderSwap ? 2 : 1
  } else if (crossGender && !hasGenderSwap) {
    genderScore = 0
  } else {
    genderScore = 2
  }

  // 角色位置维度（role-reversal 仅对当前角色生效，由调用方筛选后传入）
  const hasRoleReversal = playedMissions.includes('role-reversal')
  const positionScore = (hasRoleReversal || role.position === identity.role) ? 2 : 0

  let score = genreScore + genderScore + positionScore

  // 独角兽
  if (playedMissions.includes('solo-star') && role.sceneType === '独角戏') score += 2

  // 戏霸（多角色）由外部处理

  return score
}

// 过滤角色专属任务牌（role-reversal / gender-swap 只对打出时对应的角色生效）
export function filterMissionsForRole(allPlayedCards, roleKey) {
  return allPlayedCards
    .filter(c => {
      if (c.cardId === 'role-reversal' || c.cardId === 'gender-swap') {
        return c.roleKey === roleKey
      }
      return true
    })
    .map(c => c.cardId)
}

// 计算参演奖励
export function calcPerformanceBonus(rolesWon) {
  return rolesWon.length > 0 ? 1 : 0
}

// 计算累积型任务牌得分（10轮结束后）
export function calcHeldMissions(heldMissions, allRounds, playerId) {
  let score = 0

  // 电影学家：参演过的不同剧型 × 0.5
  if (heldMissions.includes('genre-enthusiast')) {
    const genres = new Set()
    allRounds.forEach(round => {
      if (round.castings) {
        Object.values(round.castings).forEach(casting => {
          if (casting.playerId === playerId) genres.add(round.genre)
        })
      }
    })
    score += genres.size * 0.5
  }

  // 反派专业户
  if (heldMissions.includes('villain-expert')) {
    allRounds.forEach(round => {
      if (round.castings) {
        Object.values(round.castings).forEach(casting => {
          if (casting.playerId === playerId && casting.alignment === '邪') score += 1
        })
      }
    })
  }

  // 正派专业户
  if (heldMissions.includes('hero-expert')) {
    allRounds.forEach(round => {
      if (round.castings) {
        Object.values(round.castings).forEach(casting => {
          if (casting.playerId === playerId && casting.alignment === '正') score += 1
        })
      }
    })
  }

  // 炒CP
  if (heldMissions.includes('on-screen-couple')) {
    allRounds.forEach(round => {
      if (round.castings) {
        Object.values(round.castings).forEach(casting => {
          if (casting.playerId === playerId && casting.cp) score += 1
        })
      }
    })
  }

  // 保持热度
  if (heldMissions.includes('spotlight')) {
    let maxStreak = 0, streak = 0
    allRounds.forEach(round => {
      const played = round.castings &&
        Object.values(round.castings).some(c => c.playerId === playerId)
      if (played) { streak++; maxStreak = Math.max(maxStreak, streak) }
      else streak = 0
    })
    score += Math.max(0, maxStreak - 1)
  }

  // 导演（不打出+2）
  if (heldMissions.includes('director')) score += 2

  return score
}

// 计算猜身份得分
export function calcGuessScore(myGuesses, actualIdentities, hasEagleEye) {
  let score = 0
  let correct = 0
  Object.entries(myGuesses).forEach(([targetId, guessedIdentity]) => {
    if (actualIdentities[targetId] === guessedIdentity) {
      correct++
      score += hasEagleEye ? 3 : 2
    }
  })
  return score
}

// 计算被猜中扣分
export function calcGuessedPenalty(myId, allGuesses, myIdentity) {
  let guessedCount = 0
  Object.entries(allGuesses).forEach(([guesserId, guesses]) => {
    if (guesserId !== myId && guesses[myId] === myIdentity) guessedCount++
  })
  return guessedCount > 0 ? -2 : 0
}

// 生成房间码
export function generateRoomCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// 发任务牌
export function dealMissions(playerCount, allCards) {
  const shuffled = [...allCards].sort(() => Math.random() - 0.5)
  const perPlayer = Math.floor(allCards.length / playerCount)
  const deals = []
  for (let i = 0; i < playerCount; i++) {
    deals.push(shuffled.slice(i * perPlayer, (i + 1) * perPlayer).map(c => c.instanceId))
  }
  return deals
}