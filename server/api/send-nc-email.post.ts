export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { to, cc, subject, emailBody } = body

  if (!to || !subject || !emailBody) {
    throw createError({ statusCode: 400, message: 'Missing required fields' })
  }

  const prompt = cc?.trim()
    ? `Send an email to "${to}" with CC to "${cc}", subject line "${subject}", and this exact plain text body:\n\n${emailBody}`
    : `Send an email to "${to}" with subject line "${subject}" and this exact plain text body:\n\n${emailBody}`

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      mcp_servers: [{ type: 'url', url: 'https://gmail.mcp.claude.com/mcp', name: 'gmail' }],
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw createError({ statusCode: response.status, message: err?.error?.message || `API error ${response.status}` })
  }

  const data = await response.json()
  const toolUsed = (data.content ?? []).some((b: any) => b.type === 'mcp_tool_use' || b.type === 'tool_use')
  const textBlocks = (data.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join(' ')
  const failed = /unable|cannot send|error|failed|not able/i.test(textBlocks) && !toolUsed

  if (failed) throw createError({ statusCode: 500, message: 'Gmail error: ' + textBlocks.slice(0, 200) })

  return { success: true, message: `Email sent to ${to}` }
})