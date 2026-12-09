const pageSize = 15

export async function renderAccess(root, section, ctx) {
  if (section === 'users') {
    await renderUsers(root, ctx)
    return
  }

  await renderAccessCatalog(root, ctx)
}

async function renderUsers(root, ctx) {
  const { el, api } = ctx
  const content = el('section', { class: 'panel section-content' })
  root.replaceChildren(content)

  await renderList(content, ctx, {
    path: '/admin/users',
    searchLabel: 'Search usernames',
    headings: ['Username', 'Email', 'Plan', 'Sessions', ''],
    empty: 'No users found.',
    row: (user, reload) => [
      user.username,
      user.email,
      user.plan?.displayName ?? '—',
      user.totalSessions,
      el('button', {
        type: 'button',
        class: 'button-secondary',
        'aria-label': 'View ' + user.username,
        onclick: (event) => runAction(ctx, event, () => showUser(content, ctx, user.id, reload))
      }, 'View')
    ]
  })

  async function showUser(container, context, userId, reload) {
    const user = await api('/admin/users/' + userId)
    const title = el('h2', { tabindex: '-1' }, user.username)
    const heading = el('div', { class: 'toolbar' },
      title,
      el('button', {
        type: 'button',
        class: 'button-secondary',
        onclick: (event) => runAction(context, event, reload)
      }, 'Back to users')
    )

    const facts = [
      ['Email', user.email],
      ['Email verified', user.emailVerifiedAt ? 'Yes' : 'Pending'],
      ['Plan', user.plan?.displayName ?? '—'],
      ['Sessions', user.totalSessions],
      ['Average session', user.avgSessionSecs ? roundedMinutes(user.avgSessionSecs) : '—']
    ]

    const detail = el('div', {}, heading, details(el, facts))
    container.replaceChildren(detail)
    title.focus()

    const sections = []
    if (context.can('admin.profiles.read') && user.profileId != null) {
      const profile = el('section', {}, el('h3', {}, 'Profile'))
      detail.append(profile)
      sections.push(api('/admin/profile/' + user.profileId)
        .then((record) => {
          profile.append(details(el, [
            ['First name', record.firstName || '—'],
            ['Last name', record.lastName || '—'],
            ['Profile email', record.email || '—']
          ]))
        })
        .catch((error) => {
          profile.append(el('p', {}, 'Profile details are unavailable.'))
          context.report(error)
        }))
    }

    if (Array.isArray(user.roles)) {
      const roles = el('section', {}, el('h3', {}, 'Assigned roles'))
      detail.append(roles)
      const refresh = () => showUser(container, context, userId, reload)
      sections.push(renderUserRoles(roles, context, user, refresh))
    }

    await Promise.all(sections)
  }
}

async function renderUserRoles(container, ctx, user, refresh) {
  const { el, api, can } = ctx
  const canAssign = can('admin.roles.assign')
  const assigned = user.roles
  const changeRole = (roleId, method) =>
    api('/admin/role/' + roleId + '/users/' + user.id, { method })

  const roleItems = assigned.map((role) => {
    const row = el('li', {}, role.name)
    if (canAssign) {
      row.append(' ', el('button', {
        type: 'button',
        class: 'button-secondary',
        'aria-label': 'Revoke ' + role.name + ' from ' + user.username,
        onclick: (event) => runAction(ctx, event, async () => {
          if (!window.confirm('Revoke the ' + role.name + ' role from ' + user.username + '?')) return
          await changeRole(role.id, 'DELETE')
          await refresh()
        })
      }, 'Revoke'))
    }
    return row
  })
  container.append(roleItems.length
    ? el('ul', {}, ...roleItems)
    : el('p', { class: 'muted' }, 'No roles assigned.'))

  if (!canAssign || !can('admin.roles.read')) return

  const options = []
  let page = 1
  try {
    while (true) {
      const result = await api('/admin/role?limit=100&page=' + page)
      options.push(...result.content)
      if (page >= result.totalPages) break
      page++
    }
  } catch (error) {
    container.append(el('p', {}, 'The role catalog is unavailable.'))
    ctx.report(error)
    return
  }

  const assignedIds = new Set(assigned.map((role) => String(role.id)))
  const available = options.filter((role) => !assignedIds.has(String(role.id)))
  if (!available.length) return

  const select = el('select', {
    required: true,
    'aria-label': 'Role to assign'
  }, ...available.map((role) => el('option', { value: role.id }, role.name)))
  const assign = el('button', {
    type: 'button',
    onclick: (event) => runAction(ctx, event, async () => {
      await changeRole(select.value, 'PUT')
      await refresh()
    })
  }, 'Assign role')
  container.append(el('div', { class: 'toolbar' }, select, assign))
}

async function renderAccessCatalog(root, ctx) {
  const { el, can } = ctx
  const catalog = [
    {
      name: 'Roles',
      permission: 'admin.roles.read',
      path: '/admin/role',
      searchLabel: 'Search roles',
      empty: 'No roles found.',
      headings: ['Role', 'Description', 'Permissions'],
      row: (role) => {
        const permissions = role.permissions ?? []
        const items = permissions.map((permission) => el('li', {},
          el('code', {}, permission.slug), permission.active ? '' : ' (inactive)'))
        return [
          role.name,
          role.description || '—',
          items.length
            ? el('details', {},
                el('summary', {}, permissions.length + (permissions.length === 1 ? ' permission' : ' permissions')),
                el('ul', {}, ...items))
            : '—'
        ]
      }
    },
    {
      name: 'Permissions',
      permission: 'admin.permissions.read',
      path: '/admin/permission',
      searchLabel: 'Search permission keys',
      empty: 'No permissions found.',
      headings: ['Permission', 'Description', 'Status'],
      row: (permission) => [
        el('code', {}, permission.slug),
        permission.description || '—',
        permission.active ? 'Active' : 'Inactive'
      ]
    }
  ].filter((section) => can(section.permission))

  if (!catalog.length) {
    root.replaceChildren(el('p', {}, 'You do not have access to the role or permission catalog.'))
    return
  }

  const content = el('section', { class: 'panel' })
  const navigation = el('div', { class: 'toolbar' })
  const buttons = catalog.map((section) => el('button', {
    type: 'button',
    class: 'button-secondary',
    'aria-pressed': 'false',
    onclick: (event) => runAction(ctx, event, () => open(section))
  }, section.name))

  navigation.append(...buttons)
  root.replaceChildren(navigation, content)
  await open(catalog[0])

  async function open(section) {
    const view = el('div', { class: 'section-content' })
    content.replaceChildren(view)
    buttons.forEach((button, index) =>
      button.setAttribute('aria-pressed', String(section === catalog[index])))
    await renderList(view, ctx, section)
  }
}

async function renderList(container, ctx, config) {
  const { el, api } = ctx
  let page = 1
  let keyword = ''

  const input = el('input', {
    type: 'search',
    name: 'keyword',
    maxlength: 200,
    placeholder: config.searchLabel,
    'aria-label': config.searchLabel
  })
  const results = el('div', { class: 'section-content' })
  const search = el('button', { type: 'submit' }, 'Search')
  const toolbar = el('form', {
    class: 'toolbar',
    onsubmit: (event) => {
      event.preventDefault()
      keyword = input.value.trim()
      if (config.path === '/admin/users') keyword = keyword.toLowerCase()
      page = 1
      void runAction(ctx, { currentTarget: search }, () => load())
    }
  }, input, search)

  await load()

  async function load(nextPage = page) {
    const query = new URLSearchParams({ page: nextPage, limit: pageSize })
    if (keyword) query.set('keyword', keyword)
    const data = await api(config.path + '?' + query)
    page = data.currentPage
    const headings = config.headings.map((heading) =>
      el('th', { scope: 'col' }, heading))
    const rows = data.content.map((item) =>
      el('tr', {}, ...config.row(item, load).map((value) => el('td', {}, value))))
    const table = el('div', { class: 'table-wrap' },
      el('table', {},
        el('thead', {}, el('tr', {}, ...headings)),
        el('tbody', {}, ...rows)
      )
    )
    const pager = el('div', { class: 'pager' },
      pagerButton('Previous', page - 1, page <= 1),
      el('span', { class: 'muted' }, 'Page ' + page + ' of ' + data.totalPages),
      pagerButton('Next', page + 1, page >= data.totalPages)
    )
    results.replaceChildren(rows.length ? table : el('p', {}, config.empty))
    if (data.totalPages > 1) results.append(pager)
    container.replaceChildren(toolbar, results)
  }

  function pagerButton(label, nextPage, disabled) {
    const button = el('button', {
      type: 'button',
      class: 'button-secondary',
      onclick: (event) => runAction(ctx, event, () => load(nextPage))
    }, label)
    button.disabled = disabled
    return button
  }
}

function details(el, fields) {
  return el('dl', { class: 'details-grid' }, ...fields.map(([label, value]) =>
    el('div', {}, el('dt', {}, label), el('dd', {}, value))))
}

function roundedMinutes(seconds) {
  return new Intl.NumberFormat(undefined, {
    style: 'unit',
    unit: 'minute',
    maximumFractionDigits: 1
  }).format(seconds / 60)
}

async function runAction(ctx, event, action) {
  const button = event.currentTarget
  if (button.disabled) return
  button.disabled = true
  try {
    await action()
  } catch (error) {
    ctx.report(error)
  } finally {
    button.disabled = false
  }
}
