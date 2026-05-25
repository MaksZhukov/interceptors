// @vitest-environment jsdom
/**
 * @see https://github.com/mswjs/interceptors/issues/617
 */
import { vi, beforeAll, afterEach, afterAll, it, expect } from 'vitest'
import { XMLHttpRequestInterceptor } from '../../../../src/interceptors/XMLHttpRequest'
import { createXMLHttpRequest } from '../../../helpers'

const interceptor = new XMLHttpRequestInterceptor()

beforeAll(() => {
  interceptor.apply()
})

afterEach(() => {
  interceptor.removeAllListeners()
})

afterAll(() => {
  interceptor.dispose()
})

it('marks response progress events as length-computable when the body length is known', async () => {
  interceptor.on('request', ({ controller }) => {
    controller.respondWith(new Response('hello world'))
  })

  const loadstartListener = vi.fn()
  const loadendListener = vi.fn()
  await createXMLHttpRequest((request) => {
    request.addEventListener('loadstart', loadstartListener)
    request.addEventListener('loadend', loadendListener)
    request.open('GET', '/resource')
    request.send()
  })

  const loadstart: ProgressEvent = loadstartListener.mock.calls[0][0]
  expect(loadstart.lengthComputable).toBe(true)
  expect(loadstart.total).toBe(11)

  const loadend: ProgressEvent = loadendListener.mock.calls[0][0]
  expect(loadend.lengthComputable).toBe(true)
  expect(loadend.total).toBe(11)
})

it('marks response progress events as not length-computable when the body length cannot be computed', async () => {
  interceptor.on('request', ({ controller }) => {
    const response = new Response('hello world')
    // Simulate environments where cloning the response throws — e.g.
    // Node.js v18.19 throws on `structuredClone()` of Undici `Response`.
    response.clone = () => {
      throw new Error('clone failed')
    }
    controller.respondWith(response)
  })

  const loadstartListener = vi.fn()
  const loadendListener = vi.fn()
  await createXMLHttpRequest((request) => {
    request.addEventListener('loadstart', loadstartListener)
    request.addEventListener('loadend', loadendListener)
    request.open('GET', '/resource')
    request.send()
  })

  const loadstart: ProgressEvent = loadstartListener.mock.calls[0][0]
  expect(loadstart.lengthComputable).toBe(false)
  expect(loadstart.total).toBe(0)

  const loadend: ProgressEvent = loadendListener.mock.calls[0][0]
  expect(loadend.lengthComputable).toBe(false)
  expect(loadend.total).toBe(0)
})
