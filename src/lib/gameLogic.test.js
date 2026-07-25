import { describe, it, expect } from 'vitest'
import { calcRoundScore, calcGuessScore, calcGuessedPenalty, calcHeldMissions, filterMissionsForRole } from './gameLogic'

// Helpers — role shapes used across tests
const leadMale   = { position: '主角', gender: '男', alignment: '正', sceneType: '双人戏' }
const leadFemale = { position: '主角', gender: '女', alignment: '正', sceneType: '双人戏' }
const suppMale   = { position: '配角', gender: '男', alignment: '邪', sceneType: '双人戏' }
const soloFemale = { position: '主角', gender: '女', alignment: '灰', sceneType: '独角戏' }

// --- calcRoundScore ---

describe('calcRoundScore — base scoring', () => {
  it('full match scores 6 (genre+gender+position all +2)', () => {
    // alpha-ceo: genres=['爱情','职场'], gender='男', role='主角'
    expect(calcRoundScore('alpha-ceo', '爱情', leadMale)).toBe(6)
  })

  it('no genre match loses 2 pts', () => {
    expect(calcRoundScore('alpha-ceo', '喜剧', leadMale)).toBe(4)
  })

  it('cross-gender scores 0 for gender dimension', () => {
    // alpha-ceo (男) in a female role, no gender-swap
    expect(calcRoundScore('alpha-ceo', '爱情', leadFemale)).toBe(4) // genre+position, no gender
  })

  it('genderless identity always scores +1 for gender', () => {
    // comedian: genres=['家庭','喜剧'], gender='无', role='配角'
    const result = calcRoundScore('comedian', '喜剧', suppMale)
    // genre+2, gender+1, position+2 (配角 matches 配角)
    expect(result).toBe(5)
  })

  it('position mismatch scores 0 for position', () => {
    // alpha-ceo is 主角, but role is 配角 — genre+2, gender+2 (both male), position+0
    expect(calcRoundScore('alpha-ceo', '爱情', suppMale)).toBe(4)
  })
})

describe('calcRoundScore — role-reversal', () => {
  it('role-reversal gives +2 for position regardless of mismatch', () => {
    // alpha-ceo (主角) in 配角 role — normally 0 for position
    const without = calcRoundScore('alpha-ceo', '爱情', suppMale)
    const with_rr = calcRoundScore('alpha-ceo', '爱情', suppMale, ['role-reversal'])
    expect(with_rr - without).toBe(2)
  })

  it('role-reversal with already-matching position still scores +2', () => {
    expect(calcRoundScore('alpha-ceo', '爱情', leadMale, ['role-reversal'])).toBe(6)
  })
})

describe('calcRoundScore — gender-swap', () => {
  it('gender-swap fixes cross-gender penalty (scores +2 instead of 0)', () => {
    const without = calcRoundScore('alpha-ceo', '爱情', leadFemale)           // gender=0
    const withSwap = calcRoundScore('alpha-ceo', '爱情', leadFemale, ['gender-swap']) // gender=2
    expect(without).toBe(4)
    expect(withSwap).toBe(6)
  })

  it('gender-swap upgrades genderless from +1 to +2', () => {
    const without  = calcRoundScore('comedian', '喜剧', suppMale)                 // gender=1
    const withSwap = calcRoundScore('comedian', '喜剧', suppMale, ['gender-swap']) // gender=2
    expect(withSwap - without).toBe(1)
  })
})

describe('calcRoundScore — genre bonus cards', () => {
  it('comedy-king adds +2 when identity does NOT match genre', () => {
    // alpha-ceo genres=['爱情','职场'], playing Comedy (no match)
    const without = calcRoundScore('alpha-ceo', '喜剧', leadMale)
    const with_ck = calcRoundScore('alpha-ceo', '喜剧', leadMale, ['comedy-king'])
    expect(with_ck - without).toBe(2)
  })

  it('comedy-king gives +3 total for genre when identity already matches (not +4)', () => {
    // comedian genres=['家庭','喜剧'], playing Comedy — identity already gives +2
    const without = calcRoundScore('comedian', '喜剧', suppMale)            // genre=2
    const with_ck = calcRoundScore('comedian', '喜剧', suppMale, ['comedy-king']) // genre=3
    expect(with_ck - without).toBe(1) // +3 vs +2, not +4
  })

  it('genre bonus card does not apply when genre does not match card', () => {
    // comedy-king played but genre is 恐怖
    const without = calcRoundScore('alpha-ceo', '恐怖', leadMale)
    const with_ck = calcRoundScore('alpha-ceo', '恐怖', leadMale, ['comedy-king'])
    expect(with_ck).toBe(without)
  })

  it('retro bonus applies to 年代 genre', () => {
    // veteran: genres=['悬疑','年代'], gender='无', role='主角'
    const without  = calcRoundScore('veteran', '年代', leadMale)
    const withRetro = calcRoundScore('veteran', '年代', leadMale, ['retro'])
    // identity already matches 年代 → +3 instead of +2
    expect(withRetro - without).toBe(1)
  })
})

describe('calcRoundScore — solo-star', () => {
  it('solo-star adds +2 in a solo scene', () => {
    const without = calcRoundScore('sweetheart', '爱情', soloFemale)
    const with_ss = calcRoundScore('sweetheart', '爱情', soloFemale, ['solo-star'])
    expect(with_ss - without).toBe(2)
  })

  it('solo-star has no effect in a non-solo scene', () => {
    const without = calcRoundScore('sweetheart', '爱情', leadFemale)
    const with_ss = calcRoundScore('sweetheart', '爱情', leadFemale, ['solo-star'])
    expect(with_ss).toBe(without)
  })
})

// --- filterMissionsForRole ---

describe('filterMissionsForRole — role-reversal and gender-swap are role-specific', () => {
  it('role-reversal only passes through for the role it was played against', () => {
    const cards = [{ cardId: 'role-reversal', playerId: 'p1', roleKey: 'A' }]
    expect(filterMissionsForRole(cards, 'A')).toContain('role-reversal')
    expect(filterMissionsForRole(cards, 'B')).not.toContain('role-reversal')
  })

  it('gender-swap only passes through for the role it was played against', () => {
    const cards = [{ cardId: 'gender-swap', playerId: 'p1', roleKey: 'B' }]
    expect(filterMissionsForRole(cards, 'A')).not.toContain('gender-swap')
    expect(filterMissionsForRole(cards, 'B')).toContain('gender-swap')
  })

  it('genre bonus cards pass through for all roles regardless of roleKey', () => {
    const cards = [{ cardId: 'comedy-king', playerId: 'p1', roleKey: 'A' }]
    expect(filterMissionsForRole(cards, 'A')).toContain('comedy-king')
    expect(filterMissionsForRole(cards, 'B')).toContain('comedy-king')
  })

  it('mix: role-reversal scoped to A, comedy-king available for both', () => {
    const cards = [
      { cardId: 'role-reversal', playerId: 'p1', roleKey: 'A' },
      { cardId: 'comedy-king', playerId: 'p1', roleKey: 'A' },
    ]
    expect(filterMissionsForRole(cards, 'A')).toEqual(expect.arrayContaining(['role-reversal', 'comedy-king']))
    expect(filterMissionsForRole(cards, 'B')).toContain('comedy-king')
    expect(filterMissionsForRole(cards, 'B')).not.toContain('role-reversal')
  })
})

describe('role-reversal and gender-swap do not bleed into other roles', () => {
  it('role-reversal only boosts position score for Role A, not Role B', () => {
    const cards = [{ cardId: 'role-reversal', playerId: 'p1', roleKey: 'A' }]

    // alpha-ceo is 主角; suppMale is 配角 — position mismatch, normally 0
    const missionsA = filterMissionsForRole(cards, 'A')
    const missionsB = filterMissionsForRole(cards, 'B')

    const scoreA = calcRoundScore('alpha-ceo', '爱情', suppMale, missionsA) // gets +2 position
    const scoreB = calcRoundScore('alpha-ceo', '爱情', suppMale, missionsB) // no role-reversal

    expect(scoreA - scoreB).toBe(2) // only Role A benefits
  })

  it('gender-swap only fixes cross-gender for Role B, not Role A', () => {
    const cards = [{ cardId: 'gender-swap', playerId: 'p1', roleKey: 'B' }]

    // alpha-ceo is 男; leadFemale is a female role — cross-gender, normally 0 for gender
    const missionsA = filterMissionsForRole(cards, 'A')
    const missionsB = filterMissionsForRole(cards, 'B')

    const scoreA = calcRoundScore('alpha-ceo', '爱情', leadFemale, missionsA) // still 0 for gender
    const scoreB = calcRoundScore('alpha-ceo', '爱情', leadFemale, missionsB) // gender-swap fixes it

    expect(scoreB - scoreA).toBe(2) // only Role B benefits
  })
})

describe('comedy-king stacks across multiple roles in the same round', () => {
  it('applies the genre bonus independently to each matching role', () => {
    // alpha-ceo (no comedy match) wins 2 comedy roles — each should get +2
    const base1 = calcRoundScore('alpha-ceo', '喜剧', leadMale)
    const base2 = calcRoundScore('alpha-ceo', '喜剧', suppMale)
    const with1 = calcRoundScore('alpha-ceo', '喜剧', leadMale, ['comedy-king'])
    const with2 = calcRoundScore('alpha-ceo', '喜剧', suppMale, ['comedy-king'])
    expect(with1 - base1).toBe(2)
    expect(with2 - base2).toBe(2)
  })

  it('total bonus across 2 roles for an identity that already matches comedy is +1 per role', () => {
    // comedian (matches 喜剧) — card upgrades +2→+3, so net +1 per role
    const base1 = calcRoundScore('comedian', '喜剧', suppMale)
    const base2 = calcRoundScore('comedian', '喜剧', leadFemale)
    const with1 = calcRoundScore('comedian', '喜剧', suppMale, ['comedy-king'])
    const with2 = calcRoundScore('comedian', '喜剧', leadFemale, ['comedy-king'])
    expect(with1 - base1).toBe(1)
    expect(with2 - base2).toBe(1)
  })
})

// --- calcGuessScore ---

describe('calcGuessScore', () => {
  const actual = { p1: 'alpha-ceo', p2: 'comedian', p3: 'sweetheart' }

  it('correct guesses score +2 each without eagle-eye', () => {
    const guesses = { p1: 'alpha-ceo', p2: 'comedian' }
    expect(calcGuessScore(guesses, actual, false)).toBe(4)
  })

  it('correct guesses score +3 each with eagle-eye', () => {
    const guesses = { p1: 'alpha-ceo', p2: 'comedian' }
    expect(calcGuessScore(guesses, actual, true)).toBe(6)
  })

  it('wrong guesses score 0', () => {
    const guesses = { p1: 'comedian', p2: 'alpha-ceo' }
    expect(calcGuessScore(guesses, actual, false)).toBe(0)
  })

  it('empty guesses score 0', () => {
    expect(calcGuessScore({}, actual, false)).toBe(0)
  })
})

// --- calcGuessedPenalty ---

describe('calcGuessedPenalty', () => {
  it('returns -2 if at least one other player guessed your identity correctly', () => {
    const allGuesses = {
      p2: { p1: 'alpha-ceo' },
      p3: { p1: 'comedian' },
    }
    expect(calcGuessedPenalty('p1', allGuesses, 'alpha-ceo')).toBe(-2)
  })

  it('returns 0 if nobody guessed your identity correctly', () => {
    const allGuesses = {
      p2: { p1: 'comedian' },
      p3: { p1: 'sweetheart' },
    }
    expect(calcGuessedPenalty('p1', allGuesses, 'alpha-ceo')).toBe(0)
  })

  it('does not count your own guess against yourself', () => {
    const allGuesses = {
      p1: { p1: 'alpha-ceo' }, // player guessing themselves (shouldn't happen but guard it)
    }
    expect(calcGuessedPenalty('p1', allGuesses, 'alpha-ceo')).toBe(0)
  })
})

// --- calcHeldMissions ---

describe('calcHeldMissions', () => {
  it('genre-enthusiast counts distinct genres at +0.5 each', () => {
    const rounds = [
      { genre: '喜剧', castings: { A: { playerId: 'p1' } } },
      { genre: '爱情', castings: { A: { playerId: 'p1' } } },
      { genre: '喜剧', castings: { A: { playerId: 'p1' } } }, // duplicate, should not double-count
    ]
    expect(calcHeldMissions(['genre-enthusiast'], rounds, 'p1')).toBe(1) // 2 genres × 0.5
  })

  it('villain-expert scores +1 per evil role', () => {
    const rounds = [
      { genre: '悬疑', castings: { A: { playerId: 'p1', alignment: '邪' }, B: { playerId: 'p1', alignment: '邪' } } },
      { genre: '爱情', castings: { A: { playerId: 'p1', alignment: '正' } } },
    ]
    expect(calcHeldMissions(['villain-expert'], rounds, 'p1')).toBe(2)
  })

  it('hero-expert scores +1 per good role', () => {
    const rounds = [
      { genre: '爱情', castings: { A: { playerId: 'p1', alignment: '正' }, B: { playerId: 'p2', alignment: '正' } } },
    ]
    expect(calcHeldMissions(['hero-expert'], rounds, 'p1')).toBe(1)
  })

  it('on-screen-couple scores +1 per CP role', () => {
    const rounds = [
      { genre: '爱情', castings: { A: { playerId: 'p1', cp: true }, B: { playerId: 'p1', cp: true } } },
    ]
    expect(calcHeldMissions(['on-screen-couple'], rounds, 'p1')).toBe(2)
  })

  it('multiple held missions stack', () => {
    const rounds = [
      { genre: '喜剧', castings: { A: { playerId: 'p1', alignment: '邪', cp: false } } },
    ]
    // villain-expert +1, genre-enthusiast +0.5
    expect(calcHeldMissions(['villain-expert', 'genre-enthusiast'], rounds, 'p1')).toBe(1.5)
  })

  it('returns 0 with no held missions', () => {
    const rounds = [{ genre: '爱情', castings: { A: { playerId: 'p1', alignment: '正' } } }]
    expect(calcHeldMissions([], rounds, 'p1')).toBe(0)
  })
})
