const labels = { off: 'Off for everyone', testers: 'Selected testers', everyone: 'Everyone' }

export async function renderFeatures(content, _page, { api, can, el, report }) {
  const flags = await api('/admin/features')
  const editable = can('admin.features.update')
  content.append(el('p', { class: 'muted' }, 'Changes apply on the next hosted request. Local desktop accounts are separate.'))
  for (const flag of flags) {
    const mode = el('select', { disabled: !editable }, flag.modes.map(value =>
      el('option', { value, selected: value === flag.mode }, labels[value])))
    const testers = el('textarea', { rows: 3, disabled: !editable, spellcheck: 'false',
      placeholder: 'One username per line or separated by commas' }, flag.testers.join('\n'))
    const status = el('span', { role: 'status', class: 'muted' })
    const submit = el('button', { type: 'submit' }, 'Save rollout')
    const form = el('form', { class: 'panel field' },
      el('h2', {}, flag.key), el('div', {}, flag.description),
      el('label', { class: 'field' }, 'Audience', mode),
      el('label', { class: 'field' }, 'Tester usernames', testers),
      el('small', { class: 'muted' }, 'The tester list is kept when you switch the feature off. Only Selected testers uses this list.'),
      editable ? el('div', { class: 'actions' }, submit, status) : el('span', { class: 'muted' }, 'Read only'))
    form.addEventListener('input', () => { status.textContent = '' })
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (!editable || submit.disabled) return
      const names = testers.value.split(/[,\n]/).map(name => name.trim().toLowerCase()).filter(Boolean)
      const body = { mode: mode.value, testers: [...new Set(names)] }
      report('')
      submit.disabled = mode.disabled = testers.disabled = true
      status.textContent = 'Saving…'
      try {
        await api('/admin/features/' + encodeURIComponent(flag.key), { method: 'PUT', body })
        testers.value = body.testers.join('\n')
        status.textContent = 'Saved'
      } catch (error) {
        status.textContent = 'Changes not saved'
        report(error)
      } finally {
        submit.disabled = mode.disabled = testers.disabled = false
      }
    })
    content.append(form)
  }
}
