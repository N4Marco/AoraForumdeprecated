export const BLOCK_TYPE_OPTIONS = [
  {
    key: 'paragraph',
    label: 'Paragraph',
    icon: 'document-text-outline',
    placeholder: 'Write paragraph...'
  },
  {
    key: 'image',
    label: 'Picture',
    icon: 'image-outline',
    placeholder: 'Add a picture...'
  },
  {
    key: 'video',
    label: 'Video',
    icon: 'videocam-outline',
    placeholder: 'Add a video...'
  }
]

export const getBlockTypeLabel = (key) =>
  BLOCK_TYPE_OPTIONS.find((option) => option.key === key).label
export const getBlockTypeIcon = (key) =>
  BLOCK_TYPE_OPTIONS.find((option) => option.key === key).icon
export const getBlockTypePlaceholder = (key) =>
  BLOCK_TYPE_OPTIONS.find((option) => option.key === key).placeholder

export const parseContentRaw = (contentRaw = '') => {
  if (typeof contentRaw !== 'string') return { blocks: [] }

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
    return { blocks: [] }
  } catch {
    return { blocks: [] }
  }
}

export const createSegmentStyle = (style = {}) => ({
  bold: !!style.bold,
  italic: !!style.italic,
  color: style.color ?? 'default'
})

export const createTextSegment = (text = '', style = {}) => ({
  text,
  ...createSegmentStyle(style)
})

export const sanitizeSegments = (segments = []) => {
  if (!Array.isArray(segments) || !segments.length) {
    return [createTextSegment('')]
  }

  return segments.map((segment) =>
    createTextSegment(segment?.text, createSegmentStyle(segment || {}))
  )
}

export const buildRawContentBlocks = (localBlocks) => {
  const blocksPayload = localBlocks
    .map((block) => {
      if (block.type === 'paragraph') {
        const content = sanitizeSegments(block.content)
        const text = content.map((segment) => segment.text).join('')
        if (text.length === 0 || text.trim() === '') return null

        return {
          type: block.type,
          content
        }
      }

      if (block.type === 'image' && block.image?.uri) {
        return { type: 'image' }
      }

      if (block.type === 'video' && block.video?.uri) {
        return { type: 'video' }
      }

      return null
    })
    .filter(Boolean)

  return JSON.stringify({ blocks: blocksPayload })
}

export const buildRawContentSubmitPayload = (localBlocks = []) => {
  const mediaQueue = []

  const blocksPayload = localBlocks
    .map((block) => {
      if (block.type === 'paragraph') {
        const content = sanitizeSegments(block.content)
        const text = content.map((segment) => segment.text).join('')
        if (text.length === 0 || text.trim() === '') return null

        return {
          type: 'paragraph',
          content
        }
      }

      if (block.type === 'image' && block.image?.uri) {
        const mediaRefKey = `media-${block.id}`
        mediaQueue.push({
          mediaRefKey,
          type: 'image',
          asset: block.image
        })

        return {
          type: 'image',
          mediaRefKey
        }
      }

      if (block.type === 'video' && block.video?.uri) {
        const mediaRefKey = `media-${block.id}`
        mediaQueue.push({
          mediaRefKey,
          type: 'video',
          asset: block.video
        })

        return {
          type: 'video',
          mediaRefKey
        }
      }

      return null
    })
    .filter(Boolean)

  return {
    contentRaw: JSON.stringify({ blocks: blocksPayload }),
    mediaQueue
  }
}

export const getContentRawBlocks = (contentRaw = '') => {
  const parsed = parseContentRaw(contentRaw)
  return Array.isArray(parsed.blocks) ? parsed.blocks : []
}
