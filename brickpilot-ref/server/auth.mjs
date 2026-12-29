import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const COOKIE_NAME = 'formstead_session'
const SESSION_SECRET = process.env.FORMSTEAD_SESSION_SECRET || randomBytes(32).toString('hex')
const SESSION_TTL_MS = 1000 * 60 * 60 * 12 // 12 hours

const PUBLIC_API_PATHS = new Set([
  '/api/health',
  '/api/render/health',
  '/api/inspiration/health',
  '/api/villas/health',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/session',
])

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a))
  const bufB = Buffer.from(String(b))
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url')
  const sig = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, sig] = parts
  const expected = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
  if (!safeEqual(sig, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof data.exp !== 'number' || Date.now() > data.exp) return null
    return data
  } catch {
    return null
  }
}

function parseCookies(cookieHeader = '') {
  const out = {}
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = decodeURIComponent(part.slice(idx + 1).trim())
    out[key] = val
  }
  return out
}

export function getAuthenticatedSession(req) {
  const cookies = parseCookies(req.headers?.cookie || '')
  const cookieToken = cookies[COOKIE_NAME]
  const verifiedCookie = verifyToken(cookieToken)
  if (verifiedCookie) return verifiedCookie

  const authHeader = req.headers?.authorization || ''
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim()
    const configuredToken = process.env.FORMSTEAD_ACCESS_TOKEN
    if (configuredToken && safeEqual(bearer, configuredToken)) {
      return { sub: 'token-user', role: 'authorized' }
    }
    const verifiedBearer = verifyToken(bearer)
    if (verifiedBearer) return verifiedBearer
  }
  return null
}

function sendJson(res, code, obj, extraHeaders = {}) {
  res.writeHead(code, { 'content-type': 'application/json', ...extraHeaders })
  res.end(JSON.stringify(obj))
}

export function isPublicApiPath(url = '') {
  const pathname = url.split('?')[0]
  return PUBLIC_API_PATHS.has(pathname)
}

export async function handleAuthRoutes(req, res, readJson) {
  const pathname = (req.url || '').split('?')[0]

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { status: 'ok', service: 'formstead-server' })
    return true
  }

  if (pathname === '/api/auth/session' && req.method === 'GET') {
    const session = getAuthenticatedSession(req)
    sendJson(res, 200, {
      authenticated: Boolean(session),
      user: session ? { sub: session.sub, role: session.role } : null,
    })
    return true
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    sendJson(
      res,
      200,
      { ok: true },
      { 'set-cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` },
    )
    return true
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const expectedEmail = process.env.FORMSTEAD_ACCESS_EMAIL
    const expectedPassword = process.env.FORMSTEAD_ACCESS_PASSWORD
    if (!expectedEmail || !expectedPassword) {
      sendJson(res, 503, {
        error: 'Server access credentials are not configured. Set FORMSTEAD_ACCESS_EMAIL and FORMSTEAD_ACCESS_PASSWORD on the server.',
      })
      return true
    }
    let body
    try {
      body = await readJson(req, 16 * 1024)
    } catch {
      sendJson(res, 400, { error: 'Invalid login payload.' })
      return true
    }
    const emailOk = safeEqual((body?.email || '').trim().toLowerCase(), expectedEmail.trim().toLowerCase())
    const passOk = safeEqual(body?.password || '', expectedPassword)
    if (!emailOk || !passOk) {
      sendJson(res, 401, { error: 'Invalid credentials.' })
      return true
    }
    const token = signToken({ sub: expectedEmail.trim().toLowerCase(), role: 'authorized', exp: Date.now() + SESSION_TTL_MS })
    const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    sendJson(
      res,
      200,
      { ok: true, authenticated: true },
      {
        'set-cookie': `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secureFlag}`,
      },
    )
    return true
  }

  return false
}

export function requireApiAuth(req, res) {
  if (!req.url?.startsWith('/api/')) return true
  if (isPublicApiPath(req.url)) return true
  const session = getAuthenticatedSession(req)
  if (!session) {
    sendJson(res, 401, { error: 'Authentication required to access this application endpoint.' })
    return false
  }
  return true
}
