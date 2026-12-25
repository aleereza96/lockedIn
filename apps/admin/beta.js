export async function renderBeta(content, _page, { api, can, el, report }) {
  let version = 0
  async function show(kind, page = 1) {
    const current = ++version
    report('')
    try {
      const { items, more } = await api('/admin/beta?kind=' + kind + '&page=' + page)
      if (current !== version) return
      const button = (label, onclick, disabled) => el('button', { type: 'button', onclick, disabled }, label)
      content.replaceChildren(el('div', { class: 'actions' },
        button('Requests', () => show('requests'), kind === 'requests'),
        button('Feedback', () => show('feedback'), kind === 'feedback'),
        button('Refresh', () => show(kind, page))))
      if (!items.length) content.append(el('p', {}, 'No ' + kind + ' yet.'))
      for (const item of items) {
        const row = el('div', { class: 'panel field' }, el('small', { class: 'muted' }, new Date(item.date).toLocaleString()),
          el('div', { style: 'overflow-wrap:anywhere;white-space:pre-wrap' }, item.email ?? item.message))
        if (kind === 'requests') {
          const status = el('span', { role: 'status' }, item.status)
          row.append(status)
          if (item.status !== 'Joined' && can('admin.beta.invite')) {
            const send = button(item.status === 'Requested' ? 'Send invitation' : 'Resend invitation', async () => {
              if (send.disabled || !confirm('Email a seven-day invitation to ' + item.email + '? Any previous code will expire.')) return
              send.disabled = true
              try {
                await api('/admin/beta/' + item.id + '/invite', { method: 'POST', body: {} })
                status.textContent = 'Invited'
                send.textContent = 'Resend invitation'
              } catch {
                status.textContent = 'Delivery unconfirmed. Refresh before retrying.'
              } finally { send.disabled = false }
            })
            row.append(send)
          }
        }
        content.append(row)
      }
      content.append(el('div', { class: 'actions' }, button('Previous', () => show(kind, page - 1), page === 1),
        'Page ' + page, button('Next', () => show(kind, page + 1), !more)))
    } catch (error) { if (current === version) report(error) }
  }
  await show('requests')
}
