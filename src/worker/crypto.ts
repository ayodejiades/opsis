const enc = new TextEncoder()
const ITERATIONS = 100_000

export const toHex = (b: ArrayBuffer | Uint8Array): string => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
export const fromHex = (h: string): Uint8Array => new Uint8Array((h.match(/../g) ?? []).map((x) => parseInt(x, 16)))

export async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS }, key, 256)
  return toHex(bits)
}

export const newSalt = (): Uint8Array => crypto.getRandomValues(new Uint8Array(16))

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export const newToken = (): string => toHex(crypto.getRandomValues(new Uint8Array(32)))

export async function sha256(s: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
}

const COMMON = new Set(
  ('password 12345678 123456789 1234567890 qwertyuiop password1 iloveyou 11111111 00000000 abc12345 password123 admin123 welcome1 letmein1 football1 ' +
    'monkey123 dragon123 sunshine1 princess1 123123123 12341234 11223344 qwerty123 1q2w3e4r asdfghjk zxcvbnm1 master123 login123 passw0rd abcd1234 nigeria1 lagos123 nigerian ' +
    'iloveyou1 trustno1 baseball1 superman1 michael1 shadow123 whatever1 starwars1 computer1 internet1 samsung1 lovely123 blessing1 godisgood jesus123 chelsea1 arsenal1 ' +
    'liverpool1 manutd123 987654321 147258369 159753123 qazwsxedc q1w2e3r4 aa123456 a1234567 asdf1234 test1234 changeme1 default1 secret123 sample123 hello123 ' +
    'opsis123 opsisopsis').split(' '),
)
export const isCommonPassword = (p: string): boolean => COMMON.has(p.toLowerCase())
