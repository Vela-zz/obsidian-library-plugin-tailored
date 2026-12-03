import { vi } from 'vitest'
import { requestUrl, type RequestUrlParam } from 'obsidian'

export interface FakeResponse {
	status: number
	headers: Record<string, string>
	text: string
	json: unknown
	arrayBuffer: ArrayBuffer
}

export function ok(json: unknown): FakeResponse {
	return { status: 200, headers: {}, text: JSON.stringify(json), json, arrayBuffer: new ArrayBuffer(0) }
}

export function status(code: number): FakeResponse {
	return { status: code, headers: {}, text: '', json: null, arrayBuffer: new ArrayBuffer(0) }
}

// requestUrl answers through `handler`, by URL; a thrown error is a network failure.
export function answer(handler: (url: URL, param: RequestUrlParam) => FakeResponse | Promise<FakeResponse>): void {
	const fake = async (param: string | RequestUrlParam): Promise<FakeResponse> => {
		const request = typeof param === 'string' ? { url: param } : param
		return handler(new URL(request.url), request)
	}
	vi.mocked(requestUrl).mockImplementation(fake as unknown as typeof requestUrl)
}

export function askedUrls(): URL[] {
	return vi.mocked(requestUrl).mock.calls.map(([param]) => new URL(typeof param === 'string' ? param : param.url))
}
