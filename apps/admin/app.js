const app = document.querySelector('#app')
const pages = [
  { id: 'users', name: 'Users', permissions: ['admin.users.read'], module: './access.js', render: 'renderAccess' },
  { id: 'access', name: 'Access', permissions: ['admin.roles.read', 'admin.permissions.read'], module: './access.js', render: 'renderAccess' },
  { id: 'features', name: 'Feature flags', permissions: ['admin.features.read'], module: './features.js', render: 'renderFeatures' },
  { id: 'beta', name: 'Private beta', permissions: ['admin.beta.read'], module: './beta.js', render: 'renderBeta' },
  { id: 'plans', name: 'Plans', permissions: ['admin.plans.read'], module: './catalog.js', render: 'renderCatalog' },
  { id: 'topics', name: 'Topics', permissions: ['admin.topics.read'], module: './catalog.js', render: 'renderCatalog' }
]

let session
let view = 0

function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes ?? {})) {
    if (name.startsWith('on') && typeof value === 'function') {
      node.addEventListener(name.slice(2).toLowerCase(), value)
    } else if (value !== false && value != null) {
      node.setAttribute(name, value === true ? '' : String(value))
    }
  }
  node.append(...children.flat(Infinity).filter(value => value != null && value !== false)
    .map(value => value instanceof Node ? value : String(value)))
  return node
}

const can = permission => session?.permissions.has(permission) ?? false

async function api(path, { body, headers, ...options } = {}) {
  const requestSession = session
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (requestSession) requestHeaders.set('Authorization', `Bearer ${requestSession.token}`)
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json')

  const response = await fetch(`/api${path}`, {
    ...options,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && requestSession && session === requestSession) {
      session = undefined
      showSignIn('Your session ended. Sign in again to continue.')
    }
    const message = result?.message ?? result?.error?.message
    const error = new Error(Array.isArray(message) ? message.join(' ') : message || `Request failed (${response.status}).`)
    error.status = response.status
    throw error
  }
  return result?.payload ?? result
}

function showSignIn(message = '') {
  view += 1
  const feedback = el('p', { class: 'feedback', role: 'alert' }, message)
  const username = el('input', { id: 'username', name: 'username', autocomplete: 'username', required: true })
  const password = el('input', { id: 'password', name: 'password', type: 'password', autocomplete: 'current-password', required: true })
  const submit = el('button', { type: 'submit' }, 'Sign in')
  const form = el('form', {
    class: 'sign-in-form',
    async onsubmit(event) {
      event.preventDefault()
      submit.disabled = true
      feedback.textContent = ''
      try {
        const result = await api('/auth/login', { method: 'POST', body: { username: username.value.trim(), password: password.value } })
        const permissions = new Set(result.permissions)
        if (!pages.some(page => page.permissions.some(permission => permissions.has(permission)))) {
          throw new Error('This account has no access to the available admin sections.')
        }
        session = { token: result.token.accessToken, permissions, username: result.user.username }
        await showAdmin()
      } catch (error) {
        feedback.textContent = error.message
      } finally {
        password.value = ''
        submit.disabled = false
      }
    }
  }, el('label', { for: 'username' }, 'Username or email'), username,
  el('label', { for: 'password' }, 'Password'), password, feedback, submit)
  app.replaceChildren(el('main', { class: 'sign-in' }, el('section', { class: 'sign-in-card' },
    el('div', { class: 'wordmark' }, 'lockedIn'), el('h1', {}, 'Admin sign in'), form)))
}

async function showAdmin() {
  if (!session) return
  const currentView = ++view
  const available = pages.filter(page => page.permissions.some(can))
  const selected = available.find(page => page.id === location.hash.slice(1)) ?? available[0]
  const feedback = el('p', { class: 'feedback', role: 'alert' })
  const content = el('div', { class: 'section-content', 'aria-busy': 'true' }, 'Loading…')
  const nav = el('nav', { 'aria-label': 'Administration' }, available.map(page =>
    el('a', { href: `#${page.id}`, 'aria-current': page === selected ? 'page' : null }, page.name)))
  const signOut = el('button', {
    class: 'button-secondary',
    async onclick() {
      signOut.disabled = true
      try {
        await api('/auth/logout', { method: 'POST' })
        session = undefined
        showSignIn()
      } catch (error) {
        signOut.disabled = false
        feedback.textContent = error.message
      }
    }
  }, 'Sign out')

  app.replaceChildren(el('div', { class: 'workspace' },
    el('aside', { class: 'sidebar' }, el('div', { class: 'wordmark' }, 'lockedIn'),
      el('span', { class: 'muted' }, 'Administration'), nav,
      el('div', { class: 'account' }, el('span', {}, session.username), signOut)),
    el('main', { class: 'workspace-main' }, el('h1', {}, selected.name), feedback, content)))

  const report = error => {
    if (view === currentView) feedback.textContent = error?.message ?? String(error ?? '')
  }
  try {
    const screen = await import(selected.module)
    if (view !== currentView) return
    content.replaceChildren()
    await screen[selected.render](content, selected.id, { api, can, el, report })
  } catch (error) {
    if (!content.hasChildNodes() || content.textContent === 'Loading…') content.replaceChildren()
    report(error)
  } finally {
    content.setAttribute('aria-busy', 'false')
  }
}

window.addEventListener('hashchange', showAdmin)
showSignIn()
