const MAX_INTEGER = 2147483647
const PAGE_SIZE = 15

const planFields = [
  { name: 'displayName', label: 'Display name', required: true, maxlength: 500 },
  { name: 'name', label: 'Internal name', required: true, maxlength: 500 },
  { name: 'description', label: 'Description', type: 'textarea', required: true, maxlength: 500 },
  { name: 'defaultSessionSecs', label: 'Starting duration (seconds)', type: 'number', hint: 'Leave blank to let users set their own duration.' },
  { name: 'escalationEnabled', label: 'Suggest longer sessions', type: 'checkbox' },
  { name: 'escalationMinSessions', label: 'Minimum completed sessions', type: 'number' },
  { name: 'escalationStepPercent', label: 'Duration increase (%)', type: 'number' },
  { name: 'escalationCeilingSecs', label: 'Maximum suggested duration (seconds)', type: 'number', hint: 'Leave blank for no maximum.' }
]

const topicFields = [
  { name: 'label', label: 'Label', required: true, maxlength: 200 },
  { name: 'userId', label: 'Owner user ID', type: 'number', required: true, immutable: true },
  { name: 'parentId', label: 'Parent topic ID', type: 'number', hint: 'The parent must belong to the same user. Leave blank for a top-level topic.' },
  { name: 'color', label: 'Hex color', pattern: '#?(?:[a-fA-F0-9]{3,4}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})', hint: 'For example, #4d7ef6. Leave blank to clear the color.' }
]

const catalogs = {
  plans: {
    title: 'Plans',
    singular: 'plan',
    description: 'Manage starting focus durations and progression settings.',
    searchLabel: 'Search plans by name',
    fields: planFields,
    columns: ['Plan', 'Starting duration', 'Longer sessions'],
    cells: (plan) => [
      [plan.displayName, plan.name],
      [plan.defaultSessionSecs === null ? 'User sets duration' : `${plan.defaultSessionSecs} sec`],
      [plan.escalationEnabled ? 'Enabled' : 'Disabled']
    ],
    itemName: (plan) => plan.displayName,
    deleteHint: 'Plans assigned to users cannot be deleted.'
  },
  topics: {
    title: 'Topics',
    singular: 'topic',
    description: 'Manage topics belonging to lockedIn users.',
    searchLabel: 'Search topics by label',
    fields: topicFields,
    columns: ['Topic', 'Owner user ID', 'Parent topic ID'],
    cells: (topic) => [
      [topic.label, `#${topic.id}`],
      [String(topic.userId)],
      [topic.parentId === null ? 'Top level' : String(topic.parentId)]
    ],
    itemName: (topic) => topic.label,
    deleteHint: 'This also deletes its graph connections, focus sessions, reflections, and session dumps.'
  }
}

function createField(el, field, record, readOnly) {
  const { label, hint, immutable, type = 'text', ...attributes } = field
  const control = el(type === 'textarea' ? 'textarea' : 'input', {
    ...attributes,
    ...(type === 'textarea' ? { rows: 3 } : { type }),
    ...(type === 'number' ? { min: 1, max: MAX_INTEGER, step: 1 } : {})
  })
  if (type === 'checkbox') control.checked = Boolean(record?.[field.name])
  else control.value = record?.[field.name] ?? ''
  control.disabled = readOnly || Boolean(record && immutable)

  const wrapper = type === 'checkbox'
    ? el('label', { class: 'checkbox' }, control, el('span', {}, label))
    : el('label', { class: 'field' }, el('span', {}, label), control)
  if (hint) wrapper.append(el('small', { class: 'muted' }, hint))
  return { control, wrapper }
}

function formValue(control) {
  if (control.type === 'checkbox') return control.checked
  if (control.type === 'number') return control.value === '' ? null : control.valueAsNumber
  return control.value.trim() || null
}

function openDialog(el, root, title) {
  const heading = el('h2', { id: 'catalog-dialog-title' }, title)
  const dialog = el('dialog', { 'aria-labelledby': heading.id }, heading)
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  root.append(dialog)
  return dialog
}

export async function renderCatalog(root, section, ctx) {
  const catalog = catalogs[section]
  const { api, can, el, report } = ctx
  const canRead = can(`admin.${section}.read`)
  const canCreate = can(`admin.${section}.create`)
  const canEdit = can(`admin.${section}.update`)
  const canDelete = can(`admin.${section}.delete`)
  const route = `/admin/${section}`
  let page = 1
  let keyword = ''
  let requestVersion = 0

  const results = el('div', {})
  const searchInput = el('input', {
    type: 'search',
    maxlength: 200,
    'aria-label': catalog.searchLabel,
    placeholder: catalog.searchLabel
  })
  const search = el('form', {
    class: 'toolbar',
    onsubmit(event) {
      event.preventDefault()
      keyword = searchInput.value.trim()
      page = 1
      void load().catch(report)
    }
  }, searchInput, el('button', { type: 'submit' }, 'Search'))
  const toolbar = el('div', { class: 'toolbar' })
  if (canRead) toolbar.append(search)
  if (canCreate) {
    toolbar.append(el('button', { type: 'button', class: 'button-primary', onclick: () => showEditor() },
      `Add ${catalog.singular}`))
  }
  root.replaceChildren(el('p', { class: 'muted' }, catalog.description),
    toolbar, el('section', { class: 'panel' }, results))

  function showEditor(record, readOnly = false) {
    const action = readOnly ? 'View' : record ? 'Edit' : 'Add'
    const dialog = openDialog(el, root, `${action} ${catalog.singular}`)
    const form = el('form', { class: 'section-content' })
    const fieldGrid = el('div', { class: 'form-grid' })
    const fields = new Map()
    for (const field of catalog.fields) {
      const { control, wrapper } = createField(el, field, record, readOnly)
      fieldGrid.append(wrapper)
      fields.set(field.name, control)
    }

    const escalation = fields.get('escalationEnabled')
    if (escalation && !readOnly) {
      const updateRequired = () => {
        fields.get('escalationMinSessions').required = escalation.checked
        fields.get('escalationStepPercent').required = escalation.checked
      }
      escalation.addEventListener('change', updateRequired)
      updateRequired()
    }

    const save = el('button', { type: 'submit' }, 'Save')
    const close = el('button', {
      type: 'button',
      class: 'button-secondary',
      onclick: () => dialog.close()
    }, readOnly ? 'Close' : 'Cancel')
    const errorMessage = el('p', { role: 'alert', class: 'feedback' })
    const actions = el('div', { class: 'actions' }, close)
    if (!readOnly) actions.append(save)
    form.append(fieldGrid, errorMessage, actions)
    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (readOnly || save.disabled) return
      const body = {}
      for (const [name, control] of fields) {
        if (control.disabled) continue
        const value = formValue(control)
        if (control.required && value === null) {
          control.value = ''
          control.reportValidity()
          return
        }
        body[name] = value
      }
      await mutate(dialog, save, close, errorMessage, record ? `${route}/${record.id}` : route, {
        method: record ? 'PUT' : 'POST',
        body
      })
    })
    dialog.append(form)
    dialog.showModal()
  }

  function showDelete(record) {
    const dialog = openDialog(el, root, `Delete ${catalog.singular}`)
    const errorMessage = el('p', { role: 'alert', class: 'feedback' })
    const close = el('button', { type: 'button', class: 'button-secondary', onclick: () => dialog.close() }, 'Cancel')
    const confirm = el('button', {
      type: 'button',
      class: 'button-danger',
      onclick: () => mutate(dialog, confirm, close, errorMessage, `${route}/${record.id}`, {
        method: 'DELETE'
      })
    }, 'Delete')
    dialog.append(
      el('p', {}, `Permanently delete “${catalog.itemName(record)}”?`),
      el('p', { class: 'muted' }, catalog.deleteHint),
      errorMessage,
      el('div', { class: 'actions' }, close, confirm)
    )
    dialog.showModal()
    close.focus()
  }

  async function mutate(dialog, button, close, errorMessage, path, options) {
    button.disabled = true
    close.disabled = true
    errorMessage.textContent = ''
    const preventCancel = (event) => event.preventDefault()
    dialog.addEventListener('cancel', preventCancel)
    try {
      await api(path, options)
      dialog.close()
    } catch (error) {
      errorMessage.textContent = error.message
      return
    } finally {
      button.disabled = false
      close.disabled = false
      dialog.removeEventListener('cancel', preventCancel)
    }
    if (canRead) await load().catch(report)
  }

  function createRow(record) {
    const cells = catalog.cells(record).map(([value, secondary]) => {
      const cell = el('td', {}, value)
      if (secondary) cell.append(el('div', {}, el('small', { class: 'muted' }, secondary)))
      return cell
    })
    const actions = el('div', { class: 'actions' },
      el('button', {
        type: 'button',
        class: 'button-secondary',
        'aria-label': `${canEdit ? 'Edit' : 'View'} ${catalog.itemName(record)}`,
        onclick: () => showEditor(record, !canEdit)
      }, canEdit ? 'Edit' : 'View'))
    if (canDelete) {
      actions.append(el('button', {
        type: 'button',
        class: 'button-danger',
        'aria-label': `Delete ${catalog.itemName(record)}`,
        onclick: () => showDelete(record)
      }, 'Delete'))
    }
    return el('tr', {}, ...cells, el('td', {}, actions))
  }

  async function load() {
    const version = ++requestVersion
    const query = new URLSearchParams({ page, limit: PAGE_SIZE, keyword })
    results.setAttribute('aria-busy', 'true')
    try {
      const data = await api(`${route}?${query}`)
      if (version !== requestVersion) return
      const lastPage = Math.max(1, data.totalPages)
      if (page > lastPage) {
        page = lastPage
        return await load()
      }
      if (data.content.length === 0) {
        results.replaceChildren(el('p', { class: 'muted' },
          keyword ? 'No results match your search.' : `No ${catalog.title.toLowerCase()} yet.`))
        return
      }
      const headings = [...catalog.columns, 'Actions'].map((label) => el('th', { scope: 'col' }, label))
      const table = el('table', {},
        el('thead', {}, el('tr', {}, ...headings)),
        el('tbody', {}, ...data.content.map(createRow)))
      const displayedPage = data.currentPage
      const changePage = (offset) => {
        page = displayedPage + offset
        void load().catch(report)
      }
      const pagination = el('div', { class: 'pager' },
        el('button', { type: 'button', class: 'button-secondary', disabled: displayedPage === 1, onclick: () => changePage(-1) }, 'Previous'),
        el('span', { class: 'muted' }, `Page ${displayedPage} of ${lastPage}`),
        el('button', { type: 'button', class: 'button-secondary', disabled: displayedPage === lastPage, onclick: () => changePage(1) }, 'Next'))
      results.replaceChildren(el('div', { class: 'table-wrap' }, table))
      if (lastPage > 1) results.append(pagination)
    } finally {
      if (version === requestVersion) results.removeAttribute('aria-busy')
    }
  }

  if (canRead) {
    results.append(el('p', { role: 'status', class: 'muted' }, `Loading ${catalog.title.toLowerCase()}…`))
    try {
      await load()
    } catch (error) {
      results.replaceChildren(el('p', { class: 'muted' }, `Could not load ${catalog.title.toLowerCase()}.`))
      throw error
    }
  }
}
