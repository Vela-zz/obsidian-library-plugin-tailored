// Obsidian's additions to the DOM that the plugin's UI code relies on.
interface DomInfo {
	cls?: string | string[]
	text?: string
	attr?: Record<string, string | number | boolean | null>
	title?: string
	prepend?: boolean
}

type Proto = HTMLElement & Record<string, unknown>

function create(this: HTMLElement, tag: string, o?: DomInfo | string, callback?: (el: HTMLElement) => void): HTMLElement {
	const el = document.createElement(tag)
	const info: DomInfo = typeof o === 'string' ? { cls: o } : (o ?? {})
	const classes = Array.isArray(info.cls) ? info.cls : (info.cls ?? '').split(' ')
	for (const cls of classes) if (cls) el.classList.add(cls)
	if (info.text !== undefined) el.textContent = info.text
	if (info.title !== undefined) el.title = info.title
	for (const [key, value] of Object.entries(info.attr ?? {})) if (value !== null && value !== false) el.setAttribute(key, String(value))
	if (info.prepend) this.prepend(el)
	else this.appendChild(el)
	callback?.(el)
	return el
}

// Only where there is a DOM: a test file that runs esbuild asks for the node environment.
if (typeof HTMLElement !== 'undefined') patchDom()

function patchDom(): void {
	const proto = HTMLElement.prototype as Proto
	Object.assign(proto, {
		createEl: create,
		createDiv(this: HTMLElement, o?: DomInfo | string, callback?: (el: HTMLElement) => void) {
			return create.call(this, 'div', o, callback)
		},
		createSpan(this: HTMLElement, o?: DomInfo | string, callback?: (el: HTMLElement) => void) {
			return create.call(this, 'span', o, callback)
		},
		empty(this: HTMLElement) {
			this.replaceChildren()
		},
		addClass(this: HTMLElement, ...classes: string[]) {
			this.classList.add(...classes)
		},
		removeClass(this: HTMLElement, ...classes: string[]) {
			this.classList.remove(...classes)
		},
		toggleClass(this: HTMLElement, cls: string, value: boolean) {
			this.classList.toggle(cls, value)
		},
		hasClass(this: HTMLElement, cls: string) {
			return this.classList.contains(cls)
		},
		setText(this: HTMLElement, text: string) {
			this.textContent = text
		},
		setAttr(this: HTMLElement, name: string, value: string | number | boolean | null) {
			if (value === null || value === false) this.removeAttribute(name)
			else this.setAttribute(name, String(value))
		},
	})

	// The global helpers create a detached element.
	const detached = document.createDocumentFragment() as unknown as HTMLElement
	Object.assign(globalThis, {
		createEl: (tag: string, o?: DomInfo | string, callback?: (el: HTMLElement) => void) => {
			const el = create.call(detached, tag, o, callback)
			el.remove()
			return el
		},
		createDiv: (o?: DomInfo | string, callback?: (el: HTMLElement) => void) => {
			const el = create.call(detached, 'div', o, callback)
			el.remove()
			return el
		},
		createSpan: (o?: DomInfo | string, callback?: (el: HTMLElement) => void) => {
			const el = create.call(detached, 'span', o, callback)
			el.remove()
			return el
		},
	})
}
