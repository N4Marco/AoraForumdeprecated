import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useRef, useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import Toast from 'react-native-toast-message'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

import CustomButton from '../../components/CustomButton'
import {
  getTopics,
  submitPostForReview,
  uploadPostMedias
} from '../../lib/appwrite'

const BLOCK_TYPE_OPTIONS = [
  { key: 'paragraph', label: 'Paragraph' },
  { key: 'quote', label: 'Quote' },
  { key: 'image', label: 'Image' },
  { key: 'video', label: 'Video' },
  { key: 'code', label: 'Code' }
]

const COLOR_PRESETS = [
  { key: 'default', label: 'Default', value: 'default', hex: '#FFFFFF' },
  { key: 'blue', label: 'Blue', value: 'blue', hex: '#60A5FA' },
  { key: 'red', label: 'Red', value: 'red', hex: '#F87171' },
  { key: 'purple', label: 'Purple', value: 'purple', hex: '#C084FC' },
  { key: 'yellow', label: 'Yellow', value: 'yellow', hex: '#FDE047' }
]

const TEXT_BLOCK_TYPES = new Set(['paragraph', 'quote', 'code'])
const MEDIA_BLOCK_TYPES = new Set(['image', 'video'])

const DEFAULT_TEXT_STYLE = Object.freeze({
  bold: false,
  italic: false,
  color: 'default'
})

const FLOATING_TOOLBAR_WIDTH = 232
const FLOATING_TOOLBAR_VERTICAL_OFFSET = 46
const ESTIMATED_CHAR_WIDTH = 8
const ESTIMATED_LINE_HEIGHT = 20
const TEXT_INPUT_HORIZONTAL_PADDING = 12
const TEXT_INPUT_VERTICAL_PADDING = 8
const MIN_TEXT_INPUT_CONTENT_HEIGHT = ESTIMATED_LINE_HEIGHT
const MIN_TEXT_INPUT_HEIGHT =
  MIN_TEXT_INPUT_CONTENT_HEIGHT + TEXT_INPUT_VERTICAL_PADDING * 2

const createSegmentStyle = (style = {}) => ({
  bold: Boolean(style.bold),
  italic: Boolean(style.italic),
  color:
    typeof style.color === 'string' && style.color.trim()
      ? style.color
      : 'default'
})

const createTextSegment = (text = '', style = {}) => ({
  text: typeof text === 'string' ? text : String(text ?? ''),
  ...createSegmentStyle(style)
})

const areSegmentStylesEqual = (left = {}, right = {}) =>
  Boolean(left.bold) === Boolean(right.bold) &&
  Boolean(left.italic) === Boolean(right.italic) &&
  (typeof left.color === 'string' ? left.color : 'default') ===
    (typeof right.color === 'string' ? right.color : 'default')

const normalizeSegments = (segments = []) => {
  const sourceSegments = Array.isArray(segments) ? segments : []
  const compacted = sourceSegments
    .map((segment) =>
      createTextSegment(
        typeof segment?.text === 'string' ? segment.text : '',
        createSegmentStyle(segment)
      )
    )
    .filter((segment) => segment.text.length > 0)

  if (!compacted.length) return [createTextSegment('')]

  return compacted.reduce((result, segment) => {
    const previous = result[result.length - 1]
    if (previous && areSegmentStylesEqual(previous, segment)) {
      previous.text += segment.text
      return result
    }
    result.push({ ...segment })
    return result
  }, [])
}

const getSegmentsText = (segments = []) =>
  normalizeSegments(segments)
    .map((segment) => segment.text)
    .join('')

const getCharStylesFromSegments = (segments = []) => {
  const normalizedSegments = normalizeSegments(segments)
  const charStyles = []

  normalizedSegments.forEach((segment) => {
    const style = createSegmentStyle(segment)
    for (let index = 0; index < segment.text.length; index += 1) {
      charStyles.push(style)
    }
  })

  return charStyles
}

const buildSegmentsFromTextAndStyles = (text = '', charStyles = []) => {
  const normalizedText = typeof text === 'string' ? text : String(text ?? '')
  if (!normalizedText.length) return [createTextSegment('')]

  const styles = Array.isArray(charStyles) ? charStyles : []
  const nextSegments = []

  for (let index = 0; index < normalizedText.length; index += 1) {
    const character = normalizedText[index]
    const style = createSegmentStyle(
      styles[index] || styles[index - 1] || DEFAULT_TEXT_STYLE
    )
    const previous = nextSegments[nextSegments.length - 1]

    if (previous && areSegmentStylesEqual(previous, style)) {
      previous.text += character
      continue
    }

    nextSegments.push({
      text: character,
      ...style
    })
  }

  return normalizeSegments(nextSegments)
}

const reconcileSegmentsWithText = (segments = [], nextText = '') => {
  const previousSegments = normalizeSegments(segments)
  const previousText = getSegmentsText(previousSegments)
  const safeNextText =
    typeof nextText === 'string' ? nextText : String(nextText ?? '')

  if (previousText === safeNextText) return previousSegments

  const previousStyles = getCharStylesFromSegments(previousSegments)
  const previousLength = previousText.length
  const nextLength = safeNextText.length

  let prefixLength = 0
  while (
    prefixLength < previousLength &&
    prefixLength < nextLength &&
    previousText[prefixLength] === safeNextText[prefixLength]
  ) {
    prefixLength += 1
  }

  let previousSuffixIndex = previousLength - 1
  let nextSuffixIndex = nextLength - 1
  while (
    previousSuffixIndex >= prefixLength &&
    nextSuffixIndex >= prefixLength &&
    previousText[previousSuffixIndex] === safeNextText[nextSuffixIndex]
  ) {
    previousSuffixIndex -= 1
    nextSuffixIndex -= 1
  }

  const previousChangedEnd = previousSuffixIndex + 1
  const nextChangedEnd = nextSuffixIndex + 1
  const insertedLength = nextChangedEnd - prefixLength

  const styleBeforeEdit =
    previousStyles[prefixLength - 1] ||
    previousStyles[prefixLength] ||
    DEFAULT_TEXT_STYLE
  const nextStyles = [
    ...previousStyles.slice(0, prefixLength),
    ...Array.from(
      { length: Math.max(0, insertedLength) },
      () => styleBeforeEdit
    ),
    ...previousStyles.slice(previousChangedEnd)
  ]

  return buildSegmentsFromTextAndStyles(safeNextText, nextStyles)
}

const clampSelectionRange = (selection = {}, maxLength = 0) => {
  const safeMax = Math.max(0, Number(maxLength) || 0)
  const rawStart = Number(selection?.start)
  const rawEnd = Number(selection?.end)
  const start = Math.max(
    0,
    Math.min(Number.isFinite(rawStart) ? rawStart : 0, safeMax)
  )
  const end = Math.max(
    0,
    Math.min(Number.isFinite(rawEnd) ? rawEnd : start, safeMax)
  )

  if (start <= end) return { start, end }
  return { start: end, end: start }
}

const getSelectionStyles = (segments = [], selection = {}) => {
  const text = getSegmentsText(segments)
  const { start, end } = clampSelectionRange(selection, text.length)
  if (end <= start) return []
  return getCharStylesFromSegments(segments)
    .slice(start, end)
    .map((style) => createSegmentStyle(style))
}

const isRangeFullyStyled = (
  segments = [],
  selection = {},
  field = 'bold',
  expectedValue = true
) => {
  const rangeStyles = getSelectionStyles(segments, selection)
  if (!rangeStyles.length) return false
  return rangeStyles.every(
    (style) => Boolean(style[field]) === Boolean(expectedValue)
  )
}

const getUniformRangeColor = (segments = [], selection = {}) => {
  const rangeStyles = getSelectionStyles(segments, selection)
  if (!rangeStyles.length) return null
  const firstColor = rangeStyles[0].color || 'default'
  return rangeStyles.every((style) => (style.color || 'default') === firstColor)
    ? firstColor
    : null
}

const applyStyleToRange = (segments = [], selection = {}, styleUpdater) => {
  const text = getSegmentsText(segments)
  const { start, end } = clampSelectionRange(selection, text.length)
  if (end <= start || typeof styleUpdater !== 'function') {
    return normalizeSegments(segments)
  }

  const charStyles = getCharStylesFromSegments(segments)
  for (let index = start; index < end; index += 1) {
    const currentStyle = createSegmentStyle(
      charStyles[index] || DEFAULT_TEXT_STYLE
    )
    charStyles[index] = createSegmentStyle(styleUpdater(currentStyle))
  }

  return buildSegmentsFromTextAndStyles(text, charStyles)
}

const toggleRangeStyle = (segments = [], selection = {}, field = 'bold') => {
  const shouldEnable = !isRangeFullyStyled(segments, selection, field, true)
  return applyStyleToRange(segments, selection, (style) => ({
    ...style,
    [field]: shouldEnable
  }))
}

const applyRangeColor = (
  segments = [],
  selection = {},
  colorValue = 'default'
) =>
  applyStyleToRange(segments, selection, (style) => ({
    ...style,
    color: colorValue
  }))

const estimateToolbarPosition = ({
  text = '',
  start = 0,
  inputWidth = 280
}) => {
  const safeText = typeof text === 'string' ? text : String(text ?? '')
  const safeStart = Math.max(0, Math.min(start, safeText.length))
  const beforeCursorText = safeText.slice(0, safeStart)
  const lines = beforeCursorText.split('\n')
  const lineIndex = Math.max(0, lines.length - 1)
  const columnIndex = lines[lineIndex]?.length || 0
  const safeInputWidth = Math.max(
    FLOATING_TOOLBAR_WIDTH + 20,
    Number(inputWidth) || 280
  )

  const estimatedLeft =
    TEXT_INPUT_HORIZONTAL_PADDING +
    columnIndex * ESTIMATED_CHAR_WIDTH -
    FLOATING_TOOLBAR_WIDTH / 2
  const maxLeft = Math.max(8, safeInputWidth - FLOATING_TOOLBAR_WIDTH - 8)
  const left = Math.max(8, Math.min(estimatedLeft, maxLeft))

  const estimatedTop =
    TEXT_INPUT_VERTICAL_PADDING +
    lineIndex * ESTIMATED_LINE_HEIGHT -
    FLOATING_TOOLBAR_VERTICAL_OFFSET
  const top = Math.max(-34, estimatedTop)

  return { left, top }
}

const hasInlineStyles = (segments = []) =>
  normalizeSegments(segments).some(
    (segment) =>
      segment.text &&
      (segment.bold ||
        segment.italic ||
        (segment.color || 'default') !== 'default')
  )

const createBlock = (type = 'paragraph') => ({
  id: `b-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
  type,
  content: TEXT_BLOCK_TYPES.has(type) ? [createTextSegment('')] : [],
  image: null,
  video: null
})

const getBlockTypeLabel = (type = '') =>
  BLOCK_TYPE_OPTIONS.find((option) => option.key === type)?.label || 'Paragraph'

const getTextBlockPlaceholder = (type = 'paragraph') => {
  if (type === 'quote') return 'Write quote...'
  if (type === 'code') return 'Write code snippet...'
  return 'Write paragraph...'
}

const colorValueToHex = (value = 'default') => {
  const matched = COLOR_PRESETS.find((preset) => preset.value === value)
  return matched ? matched.hex : '#FFFFFF'
}

const Create = () => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isTopicsLoading, setIsTopicsLoading] = useState(true)
  const [topics, setTopics] = useState([])
  const [selectedTopicId, setSelectedTopicId] = useState('')
  const [isTopicDropdownOpen, setIsTopicDropdownOpen] = useState(false)
  const [form, setForm] = useState({
    title: ''
  })
  const [blocks, setBlocks] = useState(() => [createBlock('paragraph')])
  const [activeBlockId, setActiveBlockId] = useState('')
  const [pendingFocusBlockId, setPendingFocusBlockId] = useState('')
  const [activeTypeMenuId, setActiveTypeMenuId] = useState(null)
  const [textInputHeights, setTextInputHeights] = useState({})
  const [textInputWidths, setTextInputWidths] = useState({})
  const [floatingToolbar, setFloatingToolbar] = useState({
    blockId: null,
    start: 0,
    end: 0,
    left: 8,
    top: 0
  })
  const inputRefs = useRef({})

  const selectedTopic =
    topics.find((topic) => topic.$id === selectedTopicId) || topics[0]

  useEffect(() => {
    if (!blocks.length) return
    const hasActiveBlock = blocks.some((block) => block.id === activeBlockId)
    if (hasActiveBlock) return

    const firstTextBlock = blocks.find((block) =>
      TEXT_BLOCK_TYPES.has(block.type)
    )
    setActiveBlockId((firstTextBlock || blocks[0]).id)
  }, [activeBlockId, blocks])

  useEffect(() => {
    if (!pendingFocusBlockId) return
    const input = inputRefs.current[pendingFocusBlockId]
    if (!input?.focus) return
    input.focus()
  }, [blocks, pendingFocusBlockId])

  useEffect(() => {
    let mounted = true

    const fetchTopics = async () => {
      setIsTopicsLoading(true)
      try {
        const topicRows = await getTopics()
        if (!mounted) return

        setTopics(topicRows)
        setSelectedTopicId((current) => current || topicRows[0]?.$id || '')
        setIsTopicDropdownOpen(false)
      } catch (error) {
        if (!mounted) return
        setTopics([])
        setSelectedTopicId('')
        setIsTopicDropdownOpen(false)
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: error.message
        })
      } finally {
        if (mounted) setIsTopicsLoading(false)
      }
    }

    fetchTopics()

    return () => {
      mounted = false
    }
  }, [])

  const updateBlock = (blockId, updater) => {
    setBlocks((current) =>
      current.map((block) => {
        if (block.id !== blockId) return block
        const nextBlock = updater(block)
        return nextBlock || block
      })
    )
  }

  const insertBlockAtIndex = (insertIndex) => {
    const newBlock = createBlock('paragraph')
    setBlocks((current) => {
      const safeIndex = Math.max(0, Math.min(insertIndex, current.length))
      const nextBlocks = [...current]
      nextBlocks.splice(safeIndex, 0, newBlock)
      return nextBlocks
    })
    setActiveBlockId(newBlock.id)
    setPendingFocusBlockId(newBlock.id)
    setActiveTypeMenuId(null)
    setFloatingToolbar((current) =>
      current.blockId ? { ...current, blockId: null } : current
    )
  }

  const addBlockAtEnd = () => {
    insertBlockAtIndex(blocks.length)
  }

  const removeBlock = (blockId) => {
    setBlocks((current) => {
      if (current.length === 1) {
        const resetBlock = createBlock('paragraph')
        setActiveBlockId(resetBlock.id)
        setPendingFocusBlockId(resetBlock.id)
        return [resetBlock]
      }
      return current.filter((block) => block.id !== blockId)
    })
    setActiveTypeMenuId((current) => (current === blockId ? null : current))
    setFloatingToolbar((current) =>
      current.blockId === blockId ? { ...current, blockId: null } : current
    )
    setTextInputHeights((current) => {
      if (!(blockId in current)) return current
      const next = { ...current }
      delete next[blockId]
      return next
    })
    setTextInputWidths((current) => {
      if (!(blockId in current)) return current
      const next = { ...current }
      delete next[blockId]
      return next
    })
  }

  const updateBlockType = (blockId, nextType) => {
    if (!BLOCK_TYPE_OPTIONS.some((option) => option.key === nextType)) return

    updateBlock(blockId, (block) => {
      if (block.type === nextType) return block

      if (MEDIA_BLOCK_TYPES.has(nextType)) {
        return {
          ...block,
          type: nextType,
          content: [],
          image: null,
          video: null
        }
      }

      return {
        ...block,
        type: nextType,
        content: MEDIA_BLOCK_TYPES.has(block.type)
          ? [createTextSegment('')]
          : normalizeSegments(block.content),
        image: null,
        video: null
      }
    })

    setActiveBlockId(blockId)
    setPendingFocusBlockId(MEDIA_BLOCK_TYPES.has(nextType) ? '' : blockId)
    setActiveTypeMenuId(null)
    setFloatingToolbar((current) =>
      current.blockId === blockId ? { ...current, blockId: null } : current
    )
  }

  const onTextBlockChange = (blockId, text) => {
    updateBlock(blockId, (block) => {
      if (!TEXT_BLOCK_TYPES.has(block.type)) return block
      return {
        ...block,
        content: reconcileSegmentsWithText(block.content, text)
      }
    })
    setFloatingToolbar((current) => {
      if (current.blockId !== blockId) return current
      const adjustedRange = clampSelectionRange(
        { start: current.start, end: current.end },
        text.length
      )
      if (adjustedRange.end <= adjustedRange.start) {
        return { ...current, blockId: null }
      }
      const nextPosition = estimateToolbarPosition({
        text,
        start: adjustedRange.start,
        inputWidth: textInputWidths[blockId] || 280
      })
      return {
        ...current,
        start: adjustedRange.start,
        end: adjustedRange.end,
        left: nextPosition.left,
        top: nextPosition.top
      }
    })
  }

  const onTextBlockSelectionChange = (blockId, text, selection) => {
    const safeSelection = clampSelectionRange(selection, text.length)

    if (safeSelection.end <= safeSelection.start) {
      setFloatingToolbar((current) =>
        current.blockId === blockId ? { ...current, blockId: null } : current
      )
      return
    }

    const nextPosition = estimateToolbarPosition({
      text,
      start: safeSelection.start,
      inputWidth: textInputWidths[blockId] || 280
    })
    setActiveBlockId(blockId)
    setFloatingToolbar((current) => {
      if (
        current.blockId === blockId &&
        current.start === safeSelection.start &&
        current.end === safeSelection.end &&
        current.left === nextPosition.left &&
        current.top === nextPosition.top
      ) {
        return current
      }

      return {
        blockId,
        start: safeSelection.start,
        end: safeSelection.end,
        left: nextPosition.left,
        top: nextPosition.top
      }
    })
  }

  const applyStyleToFloatingSelection = (contentUpdater) => {
    const { blockId, start, end } = floatingToolbar
    if (!blockId || end <= start || typeof contentUpdater !== 'function') return

    updateBlock(blockId, (block) => {
      if (!TEXT_BLOCK_TYPES.has(block.type)) return block
      return {
        ...block,
        content: contentUpdater(normalizeSegments(block.content), {
          start,
          end
        })
      }
    })
    setActiveBlockId(blockId)
    setPendingFocusBlockId(blockId)
  }

  const toggleFloatingSelectionStyle = (field) => {
    applyStyleToFloatingSelection((content, selection) =>
      toggleRangeStyle(content, selection, field)
    )
  }

  const applyFloatingSelectionColor = (colorValue) => {
    applyStyleToFloatingSelection((content, selection) =>
      applyRangeColor(content, selection, colorValue)
    )
  }

  const pickImageForBlock = async (blockId) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsMultipleSelection: false
    })

    if (result.canceled || !result.assets?.length) return

    updateBlock(blockId, (block) => ({
      ...block,
      image: result.assets[0],
      video: null
    }))
  }

  const removeImageFromBlock = (blockId) => {
    updateBlock(blockId, (block) => ({
      ...block,
      image: null
    }))
  }

  const pickVideoForBlock = async (blockId) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 1,
      allowsMultipleSelection: false
    })

    if (result.canceled || !result.assets?.length) return

    updateBlock(blockId, (block) => ({
      ...block,
      video: result.assets[0],
      image: null
    }))
  }

  const removeVideoFromBlock = (blockId) => {
    updateBlock(blockId, (block) => ({
      ...block,
      video: null
    }))
  }

  const buildRawContentBlocks = (uploadedMediasByBlockId = new Map()) => {
    const blocksPayload = blocks
      .map((block) => {
        if (TEXT_BLOCK_TYPES.has(block.type)) {
          const content = normalizeSegments(block.content).filter(
            (segment) => segment.text
          )
          const text = content
            .map((segment) =>
              typeof segment.text === 'string' ? segment.text : ''
            )
            .join('')
          if (!text.trim()) return null
          return {
            type: block.type,
            content
          }
        }

        if (block.type === 'image') {
          const uploaded = uploadedMediasByBlockId.get(block.id)
          if (!uploaded?.fileId) return null
          return {
            type: 'image',
            fileId: uploaded.fileId
          }
        }

        if (block.type === 'video') {
          const uploaded = uploadedMediasByBlockId.get(block.id)
          if (!uploaded?.fileId) return null
          return {
            type: 'video',
            fileId: uploaded.fileId
          }
        }

        return null
      })
      .filter(Boolean)

    return { blocks: blocksPayload }
  }

  const submit = async () => {
    const topicId = selectedTopicId.trim()
    const title = form.title.trim()

    if (!topicId) {
      Toast.show({
        type: 'error',
        text1: 'Topic is required'
      })
      return
    }
    if (!title) {
      Toast.show({
        type: 'error',
        text1: 'Title is required'
      })
      return
    }

    setIsSubmitting(true)
    try {
      const mediaBlocks = blocks.filter(
        (block) =>
          (block.type === 'image' && block.image?.uri) ||
          (block.type === 'video' && block.video?.uri)
      )
      const uploadedMedias =
        mediaBlocks.length > 0
          ? await uploadPostMedias(
              mediaBlocks.map((block) =>
                block.type === 'video' ? block.video : block.image
              )
            )
          : []

      const uploadedMediasByBlockId = new Map(
        mediaBlocks.map((block, index) => [block.id, uploadedMedias[index]])
      )
      const contentRaw = buildRawContentBlocks(uploadedMediasByBlockId)

      if (!contentRaw.blocks.length) {
        Toast.show({
          type: 'error',
          text1: 'Content is required',
          text2: 'Write at least one block or add an image/video block.'
        })
        return
      }

      const mediaUrls = uploadedMedias.map((media) => media.url).filter(Boolean)

      await submitPostForReview({
        title,
        contentRaw,
        topicId,
        medias: mediaUrls
      })

      Toast.show({
        type: 'success',
        text1: 'Submitted',
        text2: 'Post sent for moderation review'
      })

      const resetBlock = createBlock('paragraph')
      setSelectedTopicId(topics[0]?.$id ?? '')
      setIsTopicDropdownOpen(false)
      setBlocks([resetBlock])
      setActiveBlockId(resetBlock.id)
      setPendingFocusBlockId(resetBlock.id)
      setActiveTypeMenuId(null)
      setTextInputHeights({})
      setTextInputWidths({})
      setFloatingToolbar({
        blockId: null,
        start: 0,
        end: 0,
        left: 8,
        top: 0
      })
      setForm({
        title: ''
      })
      router.push('/home')
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView className='bg-primary h-full'>
        <KeyboardAwareScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingVertical: 24,
            paddingBottom: 120
          }}
          enableOnAndroid={true}
          extraScrollHeight={80}
          keyboardOpeningTime={0}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
        >
          <Text className='text-2xl text-white font-psemibold'>
            Create Discussion
          </Text>
          <Text className='text-sm text-gray-100 mt-1'>
            Block editor mode: save `contentRaw` JSON only.
          </Text>

          <View className='mt-7'>
            <Text className='text-base text-gray-100 font-pmedium'>Topic</Text>
            {isTopicsLoading ? (
              <View className='mt-3 w-full h-12 px-4 rounded-xl bg-black-100 border border-black-200 flex-row items-center'>
                <ActivityIndicator size='small' color='#CDCDE0' />
                <Text className='text-sm text-gray-100 font-pmedium ml-2'>
                  Loading topics...
                </Text>
              </View>
            ) : null}

            {!isTopicsLoading && topics.length === 0 ? (
              <View className='mt-3 w-full h-12 px-4 rounded-xl bg-black-100 border border-black-200 justify-center'>
                <Text className='text-sm text-gray-100 font-pmedium'>
                  No topic available
                </Text>
              </View>
            ) : null}

            {!isTopicsLoading && topics.length > 0 ? (
              <View className='mt-3 w-full'>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsTopicDropdownOpen((current) => !current)}
                  className='w-full h-12 px-4 rounded-xl bg-black-100 border border-black-200 flex-row items-center justify-between'
                >
                  <Text
                    className='text-sm text-white font-pmedium flex-1 mr-3'
                    numberOfLines={1}
                  >
                    {selectedTopic
                      ? `${selectedTopic.icon || ''} ${selectedTopic.name}`
                      : 'Select topic'}
                  </Text>
                  <Text className='text-sm text-gray-100 font-pmedium'>
                    {isTopicDropdownOpen ? '^' : 'v'}
                  </Text>
                </TouchableOpacity>

                {isTopicDropdownOpen ? (
                  <View className='w-full mt-2 rounded-xl border border-black-200 bg-black-100 max-h-56 overflow-hidden'>
                    <ScrollView nestedScrollEnabled>
                      {topics.map((topic, index) => {
                        const isSelected = topic.$id === selectedTopicId
                        const isLast = index === topics.length - 1
                        return (
                          <TouchableOpacity
                            key={topic.$id}
                            activeOpacity={0.7}
                            onPress={() => {
                              setSelectedTopicId(topic.$id)
                              setIsTopicDropdownOpen(false)
                            }}
                            className={`px-4 py-3 ${!isLast ? 'border-b border-black-200' : ''} ${isSelected ? 'bg-black-200' : 'bg-black-100'}`}
                          >
                            <Text
                              className={`text-sm font-pmedium ${
                                isSelected ? 'text-secondary' : 'text-white'
                              }`}
                              numberOfLines={1}
                            >
                              {topic.icon} {topic.name}
                            </Text>
                          </TouchableOpacity>
                        )
                      })}
                    </ScrollView>
                  </View>
                ) : null}
              </View>
            ) : null}
            {!isTopicsLoading && topics.length > 0 ? (
              <Text className='text-xs text-gray-100 mt-3'>
                {selectedTopic.description}
              </Text>
            ) : null}
          </View>

          <View className='mt-7 border-2 border-black-200 bg-black-100 rounded-2xl p-4'>
            <View>
              <Text className='text-base text-gray-100 font-pmedium'>
                Title
              </Text>
              <View className='border-2 border-black-200 bg-black-100 rounded-2xl mt-2'>
                <TextInput
                  className='text-white px-4 py-4 font-psemibold text-base'
                  value={form.title}
                  placeholder='A short headline like Reddit/Medium'
                  placeholderTextColor='#7B7B8B'
                  onChangeText={(value) =>
                    setForm((current) => ({ ...current, title: value }))
                  }
                />
              </View>
            </View>

            <View className='mt-6'>
              <Text className='text-base text-gray-100 font-pmedium'>
                Content Blocks
              </Text>
              <Text className='text-xs text-gray-100 mt-1'>
                Highlight selected text to open the formatting menu near cursor.
              </Text>

              <View className='mt-3'>
                {blocks.map((block) => {
                  const blockText = TEXT_BLOCK_TYPES.has(block.type)
                    ? getSegmentsText(block.content)
                    : ''
                  const inputHeight = Math.max(
                    MIN_TEXT_INPUT_HEIGHT,
                    (textInputHeights[block.id] ||
                      MIN_TEXT_INPUT_CONTENT_HEIGHT) +
                      TEXT_INPUT_VERTICAL_PADDING * 2
                  )
                  const isToolbarVisible =
                    floatingToolbar.blockId === block.id &&
                    floatingToolbar.end > floatingToolbar.start
                  const toolbarSelection = isToolbarVisible
                    ? clampSelectionRange(
                        {
                          start: floatingToolbar.start,
                          end: floatingToolbar.end
                        },
                        blockText.length
                      )
                    : null
                  const isBoldSelected = toolbarSelection
                    ? isRangeFullyStyled(
                        block.content,
                        toolbarSelection,
                        'bold',
                        true
                      )
                    : false
                  const isItalicSelected = toolbarSelection
                    ? isRangeFullyStyled(
                        block.content,
                        toolbarSelection,
                        'italic',
                        true
                      )
                    : false
                  const selectedColor = toolbarSelection
                    ? getUniformRangeColor(block.content, toolbarSelection)
                    : null
                  const showStyledPreview = hasInlineStyles(block.content)

                  return (
                    <View
                      key={block.id}
                      className='mb-3 border-2 border-black-200 rounded-2xl bg-black-100'
                    >
                      <View className='flex-row items-center justify-between px-3 pt-3'>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            setActiveBlockId(block.id)
                            setFloatingToolbar((current) =>
                              current.blockId === block.id
                                ? { ...current, blockId: null }
                                : current
                            )
                            setActiveTypeMenuId((current) =>
                              current === block.id ? null : block.id
                            )
                          }}
                          className='px-3 py-1.5 rounded-full border border-black-200 bg-black-200'
                        >
                          <Text className='text-xs text-white font-pmedium'>
                            {getBlockTypeLabel(block.type)}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => removeBlock(block.id)}
                        >
                          <Text className='text-xs text-secondary font-pmedium'>
                            Remove
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {activeTypeMenuId === block.id ? (
                        <View className='flex-row flex-wrap px-3 mt-3'>
                          {BLOCK_TYPE_OPTIONS.map((typeOption) => {
                            const isSelected = block.type === typeOption.key
                            return (
                              <TouchableOpacity
                                key={typeOption.key}
                                activeOpacity={0.7}
                                onPress={() =>
                                  updateBlockType(block.id, typeOption.key)
                                }
                                className={`mr-2 mb-2 px-3 py-1.5 rounded-full border ${
                                  isSelected
                                    ? 'bg-secondary border-secondary'
                                    : 'bg-black-200 border-black-200'
                                }`}
                              >
                                <Text
                                  className={`text-xs font-pmedium ${
                                    isSelected ? 'text-primary' : 'text-white'
                                  }`}
                                >
                                  {typeOption.label}
                                </Text>
                              </TouchableOpacity>
                            )
                          })}
                        </View>
                      ) : null}

                      {block.type === 'image' ? (
                        <View className='px-3 pt-3 pb-3'>
                          {block.image?.uri ? (
                            <Image
                              source={{ uri: block.image.uri }}
                              className='w-full h-48 rounded-xl'
                              resizeMode='cover'
                            />
                          ) : (
                            <View className='w-full h-32 rounded-xl border border-dashed border-black-200 bg-black-200 justify-center items-center'>
                              <Text className='text-xs text-gray-100'>
                                No image selected
                              </Text>
                            </View>
                          )}

                          <View className='flex-row mt-3'>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => pickImageForBlock(block.id)}
                              className='px-3 py-2 rounded-full border border-black-200 bg-black-200 mr-2'
                            >
                              <Text className='text-xs text-white font-pmedium'>
                                {block.image?.uri
                                  ? 'Replace image'
                                  : 'Choose image'}
                              </Text>
                            </TouchableOpacity>
                            {block.image?.uri ? (
                              <TouchableOpacity
                                activeOpacity={0.7}
                                onPress={() => removeImageFromBlock(block.id)}
                                className='px-3 py-2 rounded-full border border-black-200 bg-black-200'
                              >
                                <Text className='text-xs text-secondary font-pmedium'>
                                  Remove image
                                </Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        </View>
                      ) : block.type === 'video' ? (
                        <View className='px-3 pt-3 pb-3'>
                          {block.video?.uri ? (
                            <View className='w-full min-h-[120px] rounded-xl border border-black-200 bg-black-200 px-3 py-3'>
                              <Text className='text-xs text-white font-pmedium'>
                                Video selected
                              </Text>
                              <Text
                                className='text-xs text-gray-100 mt-1'
                                numberOfLines={2}
                              >
                                {block.video.fileName ||
                                  block.video.uri?.split('/').pop() ||
                                  block.video.uri}
                              </Text>
                            </View>
                          ) : (
                            <View className='w-full h-32 rounded-xl border border-dashed border-black-200 bg-black-200 justify-center items-center'>
                              <Text className='text-xs text-gray-100'>
                                No video selected
                              </Text>
                            </View>
                          )}

                          <View className='flex-row mt-3'>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => pickVideoForBlock(block.id)}
                              className='px-3 py-2 rounded-full border border-black-200 bg-black-200 mr-2'
                            >
                              <Text className='text-xs text-white font-pmedium'>
                                {block.video?.uri
                                  ? 'Replace video'
                                  : 'Choose video'}
                              </Text>
                            </TouchableOpacity>
                            {block.video?.uri ? (
                              <TouchableOpacity
                                activeOpacity={0.7}
                                onPress={() => removeVideoFromBlock(block.id)}
                                className='px-3 py-2 rounded-full border border-black-200 bg-black-200'
                              >
                                <Text className='text-xs text-secondary font-pmedium'>
                                  Remove video
                                </Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        </View>
                      ) : (
                        <View className='px-3 pt-3 pb-3'>
                          <View
                            className={`border rounded-xl ${
                              block.type === 'quote'
                                ? 'border-secondary bg-black-200'
                                : block.type === 'code'
                                  ? 'border-black-200 bg-black-200'
                                  : 'border-black-200 bg-black-100'
                            }`}
                          >
                            <View
                              className='relative'
                              onLayout={(event) => {
                                const nextWidth = Math.round(
                                  event.nativeEvent.layout.width
                                )
                                setTextInputWidths((current) => {
                                  if (current[block.id] === nextWidth)
                                    return current
                                  return {
                                    ...current,
                                    [block.id]: nextWidth
                                  }
                                })
                              }}
                            >
                              {isToolbarVisible && toolbarSelection ? (
                                <View
                                  className='absolute rounded-xl border border-black-100 bg-black-200 px-2 py-2'
                                  style={{
                                    width: FLOATING_TOOLBAR_WIDTH,
                                    left: floatingToolbar.left,
                                    top: floatingToolbar.top,
                                    zIndex: 20
                                  }}
                                >
                                  <View className='flex-row items-center'>
                                    <TouchableOpacity
                                      activeOpacity={0.7}
                                      onPress={() =>
                                        toggleFloatingSelectionStyle('bold')
                                      }
                                      className={`mr-2 h-7 w-7 rounded-md border items-center justify-center ${
                                        isBoldSelected
                                          ? 'bg-secondary border-secondary'
                                          : 'bg-black-100 border-black-100'
                                      }`}
                                    >
                                      <Text
                                        className={`text-xs font-psemibold ${
                                          isBoldSelected
                                            ? 'text-primary'
                                            : 'text-white'
                                        }`}
                                      >
                                        B
                                      </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                      activeOpacity={0.7}
                                      onPress={() =>
                                        toggleFloatingSelectionStyle('italic')
                                      }
                                      className={`mr-2 h-7 w-7 rounded-md border items-center justify-center ${
                                        isItalicSelected
                                          ? 'bg-secondary border-secondary'
                                          : 'bg-black-100 border-black-100'
                                      }`}
                                    >
                                      <Text
                                        className={`text-xs italic ${
                                          isItalicSelected
                                            ? 'text-primary'
                                            : 'text-white'
                                        }`}
                                      >
                                        I
                                      </Text>
                                    </TouchableOpacity>

                                    <ScrollView
                                      horizontal
                                      showsHorizontalScrollIndicator={false}
                                    >
                                      {COLOR_PRESETS.map((colorPreset) => {
                                        const isSelected =
                                          selectedColor === colorPreset.value
                                        const swatchColor =
                                          colorPreset.value === 'default'
                                            ? '#FFFFFF'
                                            : colorValueToHex(colorPreset.value)

                                        return (
                                          <TouchableOpacity
                                            key={`${block.id}-${colorPreset.key}`}
                                            activeOpacity={0.7}
                                            onPress={() =>
                                              applyFloatingSelectionColor(
                                                colorPreset.value
                                              )
                                            }
                                            className={`mr-2 h-7 w-7 rounded-full border items-center justify-center ${
                                              isSelected
                                                ? 'border-secondary'
                                                : 'border-black-100'
                                            }`}
                                            style={{
                                              backgroundColor: swatchColor
                                            }}
                                          >
                                            {colorPreset.value === 'default' ? (
                                              <Text className='text-[10px] text-primary font-psemibold'>
                                                A
                                              </Text>
                                            ) : null}
                                          </TouchableOpacity>
                                        )
                                      })}
                                    </ScrollView>
                                  </View>
                                </View>
                              ) : null}

                              <TextInput
                                ref={(ref) => {
                                  if (ref) {
                                    inputRefs.current[block.id] = ref
                                    return
                                  }
                                  delete inputRefs.current[block.id]
                                }}
                                value={blockText}
                                placeholder={getTextBlockPlaceholder(
                                  block.type
                                )}
                                placeholderTextColor='#7B7B8B'
                                multiline
                                scrollEnabled={false}
                                textAlignVertical='top'
                                onFocus={() => {
                                  setActiveBlockId(block.id)
                                  if (pendingFocusBlockId === block.id) {
                                    setPendingFocusBlockId('')
                                  }
                                }}
                                onChangeText={(value) =>
                                  onTextBlockChange(block.id, value)
                                }
                                onSelectionChange={(event) =>
                                  onTextBlockSelectionChange(
                                    block.id,
                                    blockText,
                                    event.nativeEvent.selection
                                  )
                                }
                                onContentSizeChange={(event) => {
                                  const nextContentHeight = Math.ceil(
                                    event.nativeEvent.contentSize.height
                                  )
                                  setTextInputHeights((current) => {
                                    if (
                                      current[block.id] === nextContentHeight
                                    ) {
                                      return current
                                    }
                                    return {
                                      ...current,
                                      [block.id]: nextContentHeight
                                    }
                                  })
                                }}
                                style={{
                                  color: '#FFFFFF',
                                  lineHeight: ESTIMATED_LINE_HEIGHT,
                                  fontStyle:
                                    block.type === 'quote'
                                      ? 'italic'
                                      : 'normal',
                                  fontFamily:
                                    block.type === 'code'
                                      ? 'monospace'
                                      : undefined,
                                  paddingHorizontal:
                                    TEXT_INPUT_HORIZONTAL_PADDING,
                                  paddingTop: TEXT_INPUT_VERTICAL_PADDING,
                                  paddingBottom: TEXT_INPUT_VERTICAL_PADDING,
                                  minHeight: MIN_TEXT_INPUT_HEIGHT,
                                  height: inputHeight
                                }}
                              />
                            </View>
                          </View>

                          {showStyledPreview ? (
                            <View className='mt-2 rounded-xl border border-black-200 bg-black-200 px-3 py-2'>
                              <Text className='text-xs text-gray-100 mb-1'>
                                Styled preview
                              </Text>
                              <Text
                                style={{
                                  color: '#E5E7EB',
                                  lineHeight: ESTIMATED_LINE_HEIGHT
                                }}
                              >
                                {normalizeSegments(block.content)
                                  .filter((segment) => segment.text)
                                  .map((segment, index) => (
                                    <Text
                                      key={`${block.id}-preview-${index}`}
                                      style={{
                                        color:
                                          colorValueToHex(segment.color) ||
                                          '#E5E7EB',
                                        fontWeight: segment.bold
                                          ? '600'
                                          : '400',
                                        fontStyle:
                                          block.type === 'quote' ||
                                          segment.italic
                                            ? 'italic'
                                            : 'normal',
                                        fontFamily:
                                          block.type === 'code'
                                            ? 'monospace'
                                            : undefined
                                      }}
                                    >
                                      {segment.text}
                                    </Text>
                                  ))}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      )}
                    </View>
                  )
                })}

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={addBlockAtEnd}
                  className='mt-1 mb-2 w-full h-12 rounded-xl border border-black-200 bg-black-100 justify-center items-center'
                >
                  <Text className='text-sm text-secondary font-psemibold'>
                    + Add block
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <CustomButton
            title='Submit For Review'
            handlePress={submit}
            containerStyles='mt-8 mb-10'
            isLoading={isSubmitting}
          />
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Create
