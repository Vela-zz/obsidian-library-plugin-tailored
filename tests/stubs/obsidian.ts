// A minimal runtime stand-in for the `obsidian` package, which ships types only.
// Tests replace what they need with vi.mocked(...) or the helpers below.
import { vi } from 'vitest'

export interface RequestUrlParam {
	url: string
	method?: string
	contentType?: string
	body?: string | ArrayBuffer
	headers?: Record<string, string>
	throw?: boolean
}

export interface RequestUrlResponse {
	status: number
	headers: Record<string, string>
	text: string
	json: unknown
	arrayBuffer: ArrayBuffer
}

export const requestUrl = vi.fn(async (_param: RequestUrlParam | string): Promise<RequestUrlResponse> => {
	throw new Error('requestUrl is not mocked in this test')
})

let language = 'en'
export function setLanguage(value: string): void {
	language = value
}
export function getLanguage(): string {
	return language
}

export const Platform = { isMobile: false, isDesktop: true, isDesktopApp: true, isMobileApp: false, isIosApp: false, isAndroidApp: false }

export function setIcon(_el: HTMLElement, _icon: string): void {}
export function setTooltip(_el: HTMLElement, _text: string): void {}
export function normalizePath(path: string): string {
	return path.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '')
}
export function prepareSimpleSearch(query: string): (text: string) => { score: number; matches: [number, number][] } | null {
	const q = query.toLowerCase()
	return (text: string) => (text.toLowerCase().includes(q) ? { score: 0, matches: [] } : null)
}

export class Notice {
	constructor(public message: string, public timeout?: number) {}
	hide(): void {}
	setMessage(message: string): this {
		this.message = message
		return this
	}
}

export class App {}
export class TFile {
	path = ''
	basename = ''
	extension = 'md'
}
export class WorkspaceLeaf {}
export class Component {
	load(): void {}
	unload(): void {}
	register(_cb: () => void): void {}
}
export class MarkdownRenderChild extends Component {
	constructor(public containerEl: HTMLElement) {
		super()
	}
}
export class ItemView extends Component {
	contentEl: HTMLElement = document.createElement('div')
	constructor(public leaf: WorkspaceLeaf) {
		super()
	}
}

export class Modal {
	contentEl: HTMLElement = document.createElement('div')
	modalEl: HTMLElement = document.createElement('div')
	titleEl: HTMLElement = document.createElement('div')
	constructor(public app: App) {}
	open(): void {}
	close(): void {}
	onOpen(): void | Promise<void> {}
	onClose(): void {}
	setTitle(_title: string): this {
		return this
	}
}

export class SuggestModal<T> extends Modal {
	inputEl: HTMLInputElement = document.createElement('input')
	resultContainerEl: HTMLElement = document.createElement('div')
	constructor(app: App) {
		super(app)
		// as in Obsidian: the input's container, then the results, inside the modal
		this.modalEl.createDiv({ cls: 'prompt-input-container' }).appendChild(this.inputEl)
		this.modalEl.appendChild(this.resultContainerEl)
	}
	setPlaceholder(_text: string): void {}
	getSuggestions(_query: string): T[] | Promise<T[]> {
		return []
	}
	renderSuggestion(_value: T, _el: HTMLElement): void {}
	onChooseSuggestion(_item: T, _evt: MouseEvent | KeyboardEvent): void {}
	selectSuggestion(value: T, evt: MouseEvent | KeyboardEvent): void {
		this.onChooseSuggestion(value, evt)
	}
}

export interface FuzzyMatch<T> {
	item: T
	match: { score: number; matches: [number, number][] }
}
export class FuzzySuggestModal<T> extends SuggestModal<FuzzyMatch<T>> {}

export class Setting {
	settingEl: HTMLElement = document.createElement('div')
	constructor(public containerEl: HTMLElement) {}
	setName(_name: string | DocumentFragment): this {
		return this
	}
	setDesc(_desc: string | DocumentFragment): this {
		return this
	}
	setHeading(): this {
		return this
	}
	addToggle(_cb: (toggle: unknown) => unknown): this {
		return this
	}
	addText(_cb: (text: unknown) => unknown): this {
		return this
	}
	addDropdown(_cb: (dropdown: unknown) => unknown): this {
		return this
	}
	addExtraButton(_cb: (button: unknown) => unknown): this {
		return this
	}
	addButton(_cb: (button: unknown) => unknown): this {
		return this
	}
}
