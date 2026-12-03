import { describe, expect, it } from 'vitest'
import { cleanFolder, joinFolder, sectionOrder, splitOrder } from '../src/categories'
import type { ICategory } from '../src/constants'

const cat = (typeValue: string): ICategory => ({ name: typeValue, typeValue, contentType: 'movie', folder: '' })

describe('cleanFolder', () => {
	it('drops empty, dot and dot-dot segments', () => {
		expect(cleanFolder(' Library/../Movies/./ ')).toBe('Library/Movies')
		expect(cleanFolder('..')).toBe('')
	})
})

describe('joinFolder', () => {
	it('joins a parent and a child, or keeps either alone', () => {
		expect(joinFolder('Library', 'Movies')).toBe('Library/Movies')
		expect(joinFolder('', 'Movies')).toBe('Movies')
		expect(joinFolder('Library', '')).toBe('Library')
	})
})

describe('sectionOrder / splitOrder', () => {
	it('round-trips the Soon and Up next positions', () => {
		const categories = [cat('Movie'), cat('Series'), cat('Book')]
		const order = sectionOrder(categories, 1, 2)
		expect(order).toEqual([categories[0], '@soon', categories[1], '@upNext', categories[2]])
		const back = splitOrder(order)
		expect(back.categories).toEqual(categories)
		expect(back.soonAt).toBe(1)
		expect(back.upNextAt).toBe(2)
	})
})
