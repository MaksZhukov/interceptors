/**
 * Return a total byte length of the given request/response body.
 * If the `Content-Length` header is present, it will be used as the byte length.
 * Returns `null` if the body length cannot be computed (e.g. reading the body
 * throws — `structuredClone()` is known to throw on Undici `Response`
 * instances in Node.js v18.19).
 */
export async function getBodyByteLength(
  input: Request | Response
): Promise<number | null> {
  const explicitContentLength = input.headers.get('content-length')

  if (explicitContentLength != null && explicitContentLength !== '') {
    return Number(explicitContentLength)
  }

  try {
    const buffer = await input.arrayBuffer()
    return buffer.byteLength
  } catch {
    return null
  }
}
