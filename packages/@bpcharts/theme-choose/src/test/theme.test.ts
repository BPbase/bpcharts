import { describe, expect, it } from 'vitest'
import { choose, chooseCardColors, chooseEncoding, choosePalettes as p, choosePresets, keywordRole, topicColors } from '../index'

describe('Choose theme', () => {
  it('preserves every reference palette, opacity, stop and card accent', () => {
    expect({ ...p, cards: chooseCardColors }).toMatchSnapshot()
    expect(choose.colors.light.data).toEqual(p.topics)
    expect(p.channelShare[4]).toEqual(p.channelShare[6])
    expect(p.topicEmotion[8].positive).not.toEqual(p.topics[8])
    expect(p.topicEmotion[9].positive).not.toEqual(p.topics[9])
    expect(p.area.stops.map(item => item.opacity * p.area.opacity)).toEqual([0.5, 0])
    expect(p.badge.opacity).toEqual([1, 0.8, 0.7, 0.6, 0.5])
    expect(p.channelTrend).toEqual([...p.opinion].reverse())
  })
  it('keeps context-specific neutrals and negative colors distinct', () => {
    expect([p.ring.neutral, p.authorEmotion.neutral, p.trend.neutral, p.beta.neutral])
      .toEqual(['#A0A0A0', '#D8D8D8', '#828282', '#DDDDDD'])
    expect(p.reply.negative).toBe('#496379')
    expect(p.ring.negative).toBe('#587791')
  })
  it('uses the inline keyword color and supports legacy aliases', () => {
    for (const name of ['area', 'organization', 'other'] as const) {
      expect(choosePresets.keyword[name]).toBe(p.keyword[keywordRole(name)])
    }
    expect(keywordRole('constructor')).toBe('keyword')
    expect(keywordRole('unknown')).toBe('keyword')
    expect(choosePresets.keyword.area).toBe('#608D8C')
    expect(p.keywordList.location).toBe('#81A7A6')
  })
  it('assigns names once regardless of visibility, order and dimension', () => {
    const names = Array.from({ length: 10 }, (_, i) => 'Topic ' + i)
    for (const emotion of [undefined, 'positive', 'neutral', 'negative'] as const) {
      const colors = topicColors(names, emotion)
      const visible = names.filter((_, i) => i % 2 === 1).reverse()
      for (const by of ['category', 'dataset', 'series'] as const) {
        const { color } = chooseEncoding(colors, by)
        expect(color.by).toBe(by)
        expect(visible.map(name => color.assign![name])).toEqual(visible.map(name => {
          const i = names.indexOf(name)
          return emotion ? p.topicEmotion[i][emotion] : p.topics[i]
        }))
      }
    }
  })
  it('applies layer over series over preset and restores defaults without mutation', () => {
    const series = { all: 0, neutral: '#AABBCC' }
    const result = chooseEncoding('trend', 'series', series, { all: '#123456' })
    expect(result.color.assign).toEqual({ ...p.trend, all: '#123456', neutral: '#AABBCC' })
    expect(chooseEncoding('trend', 'series', series).color.assign!.all).toBe(0)
    expect(chooseEncoding('trend').color.assign).toEqual(p.trend)
    expect(chooseEncoding('trend').color.assign).not.toBe(p.trend)
    expect(Object.isFrozen(choose.colors.light.data)).toBe(true)
    expect(Object.isFrozen(p.area.stops[0])).toBe(true)
  })
  it('rejects unbounded or ambiguous inputs', () => {
    for (const names of [[' '], ['one', 'one'], Array.from({length: 11}, (_, i) => String(i))]) {
      expect(() => topicColors(names)).toThrow(RangeError)
    }
    for (const value of ['red', '#00', -1, 10, 0.1, NaN]) {
      expect(() => chooseEncoding({ x: value })).toThrow(RangeError)
    }
    expect(() => chooseEncoding('constructor' as never)).toThrow(RangeError)
  })
})
