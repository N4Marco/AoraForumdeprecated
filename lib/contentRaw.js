const EMPTY_CONTENT_RAW = Object.freeze({ blocks: [] })

export const parseContentRaw = (contentRaw = '') => {
  if (typeof contentRaw !== 'string') return EMPTY_CONTENT_RAW

  try {
    const parsed = JSON.parse(contentRaw)
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      Array.isArray(parsed.blocks)
    ) {
      return parsed
    }
    return EMPTY_CONTENT_RAW
  } catch {
    return EMPTY_CONTENT_RAW
  }
}

export const getContentRawBlocks = (contentRaw = '') => {
  const parsed = parseContentRaw(contentRaw)
  return Array.isArray(parsed.blocks) ? parsed.blocks : []
}
