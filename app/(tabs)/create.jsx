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
import { useEffect, useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import Toast from 'react-native-toast-message'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Ionicons } from '@expo/vector-icons'
import { VideoView, useVideoPlayer } from 'expo-video'

import CustomButton from '../../components/CustomButton'
import RichTextBlockEditor from '../../components/RichTextBlockEditor'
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

const TEXT_BLOCK_TYPES = new Set(['paragraph', 'quote', 'code'])
const MEDIA_BLOCK_TYPES = new Set(['image', 'video'])

const createSegmentStyle = (style = {}) => ({
  bold: !!style.bold,
  italic: !!style.italic,
  color:
    typeof style.color === 'string' && style.color.trim()
      ? style.color.trim()
      : 'default'
})

const createTextSegment = (text = '', style = {}) => ({
  text: `${text ?? ''}`,
  ...createSegmentStyle(style)
})

const areSegmentStylesEqual = (left = {}, right = {}) =>
  !!left.bold === !!right.bold &&
  !!left.italic === !!right.italic &&
  (typeof left.color === 'string' && left.color.trim()
    ? left.color.trim()
    : 'default') ===
    (typeof right.color === 'string' && right.color.trim()
      ? right.color.trim()
      : 'default')

const normalizeSegments = (segments = []) => {
  const compacted = (Array.isArray(segments) ? segments : [])
    .map((segment) =>
      createTextSegment(segment?.text, createSegmentStyle(segment || {}))
    )
    .filter((segment) => segment.text.length)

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

const createBlock = (type = 'paragraph') => ({
  id: `b-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
  type,
  content: TEXT_BLOCK_TYPES.has(type) ? [createTextSegment('')] : [],
  image: null,
  video: null
})

const getBlockTypeLabel = (type = '') =>
  BLOCK_TYPE_OPTIONS.find((option) => option.key === type)?.label ?? 'Paragraph'

const BLOCK_TYPE_ICON_MAP = Object.freeze({
  paragraph: 'document-text-outline',
  quote: 'chatbubble-ellipses-outline',
  image: 'image-outline',
  video: 'videocam-outline',
  code: 'code-slash-outline'
})

const getBlockTypeIconName = (type = 'paragraph') =>
  BLOCK_TYPE_ICON_MAP[type] ?? BLOCK_TYPE_ICON_MAP.paragraph

const getTextBlockPlaceholder = (type = 'paragraph') => {
  if (type === 'quote') return 'Write quote...'
  if (type === 'code') return 'Write code snippet...'
  return 'Write paragraph...'
}

const CreateVideoPreview = ({ uri }) => {
  const videoSource = uri ?? null
  const player = useVideoPlayer(videoSource)

  useEffect(() => {
    if (videoSource) {
      player.pause()
      player.currentTime = 0
    }
  }, [player, videoSource])

  return (
    <View className='w-full h-48 rounded-xl overflow-hidden border border-black-200 bg-black-200'>
      <VideoView
        player={player}
        style={{ width: '100%', height: '100%' }}
        contentFit='contain'
        nativeControls
        surfaceType='textureView'
      />
    </View>
  )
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
  const [activeTypeMenuId, setActiveTypeMenuId] = useState(null)

  const selectedTopic =
    topics.find((topic) => topic.$id === selectedTopicId) ?? topics[0]

  useEffect(() => {
    if (!blocks.length) return
    const hasActiveBlock = blocks.some((block) => block.id === activeBlockId)
    if (hasActiveBlock) return

    const firstTextBlock = blocks.find((block) =>
      TEXT_BLOCK_TYPES.has(block.type)
    )
    setActiveBlockId((firstTextBlock ?? blocks[0]).id)
  }, [activeBlockId, blocks])

  useEffect(() => {
    let mounted = true

    const fetchTopics = async () => {
      setIsTopicsLoading(true)
      try {
        const topicRows = await getTopics()
        if (!mounted) return

        const normalizedTopics = (
          Array.isArray(topicRows) ? topicRows : []
        ).map((topic = {}) => ({
          ...topic,
          $id: `${topic?.$id ?? ''}`,
          name: `${topic?.name ?? ''}`.trim(),
          description: `${topic?.description ?? ''}`.trim(),
          icon: `${topic?.icon ?? ''}`.trim()
        }))

        setTopics(normalizedTopics)
        setSelectedTopicId((current) =>
          normalizedTopics.some((topic) => topic.$id === current)
            ? current
            : (normalizedTopics[0]?.$id ?? '')
        )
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
        return nextBlock ?? block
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
    setActiveTypeMenuId(null)
  }

  const addBlockAtEnd = () => {
    insertBlockAtIndex(blocks.length)
  }

  const removeBlock = (blockId) => {
    setBlocks((current) => {
      if (current.length === 1) {
        const resetBlock = createBlock('paragraph')
        setActiveBlockId(resetBlock.id)
        return [resetBlock]
      }
      return current.filter((block) => block.id !== blockId)
    })
    setActiveTypeMenuId((current) => (current === blockId ? null : current))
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
    setActiveTypeMenuId(null)
  }

  const onTextBlockChange = (blockId, nextContent = []) => {
    updateBlock(blockId, (block) => {
      if (!TEXT_BLOCK_TYPES.has(block.type)) return block
      return {
        ...block,
        content: normalizeSegments(nextContent)
      }
    })
    setActiveBlockId(blockId)
  }

  const pickImageForBlock = async (blockId) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsMultipleSelection: false
    })

    const asset = result.assets?.[0]
    if (!asset) return

    updateBlock(blockId, (block) => ({
      ...block,
      image: asset,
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
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsMultipleSelection: false,
        quality: 1
      })

      const asset = result.assets?.[0]
      if (!asset) return

      updateBlock(blockId, (block) => ({
        ...block,
        video: asset,
        image: null
      }))
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error?.message || 'Failed to select video'
      })
    }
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
          const text = content.map((segment) => segment.text).join('')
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
      setActiveTypeMenuId(null)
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
            paddingHorizontal: 18,
            paddingTop: 20,
            paddingBottom: 30
          }}
          enableOnAndroid={true}
          enableResetScrollToCoords={false}
          extraScrollHeight={80}
          keyboardOpeningTime={0}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
        >
          <View className='rounded-3xl border border-black-200 bg-black-100 px-5 py-5'>
            <View className='flex-row items-center justify-between'>
              <View className='flex-row items-center flex-1 mr-3'>
                <View className='w-10 h-10 rounded-2xl bg-secondary items-center justify-center mr-3'>
                  <Ionicons name='create-outline' size={19} color='#161622' />
                </View>
                <View className='flex-1'>
                  <Text className='text-2xl text-white font-psemibold'>
                    Create Post
                  </Text>
                  <Text className='text-xs text-gray-100 font-pregular mt-1'>
                    Draft with blocks and submit for moderation.
                  </Text>
                </View>
              </View>
              <View className='px-3 py-1 rounded-full bg-primary border border-black-200'>
                <Text className='text-[11px] text-secondary font-psemibold'>
                  {blocks.length} blocks
                </Text>
              </View>
            </View>
          </View>

          <View className='mt-6 rounded-3xl border border-black-200 bg-black-100 px-4 py-4'>
            <View className='flex-row items-center justify-between mb-3'>
              <Text className='text-base text-white font-psemibold'>Topic</Text>
              <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center'>
                <Ionicons name='pricetags-outline' size={15} color='#CDCDE0' />
              </View>
            </View>
            {isTopicsLoading ? (
              <View className='w-full h-14 px-4 rounded-2xl bg-primary border border-black-200 flex-row items-center'>
                <ActivityIndicator size='small' color='#CDCDE0' />
                <Text className='text-sm text-gray-100 font-pmedium ml-2'>
                  Loading topics...
                </Text>
              </View>
            ) : null}

            {!isTopicsLoading && topics.length === 0 ? (
              <View className='w-full h-14 px-4 rounded-2xl bg-primary border border-black-200 justify-center'>
                <Text className='text-sm text-gray-100 font-pmedium'>
                  No topic available
                </Text>
              </View>
            ) : null}

            {!isTopicsLoading && topics.length > 0 ? (
              <View className='w-full'>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsTopicDropdownOpen((current) => !current)}
                  className={`w-full h-14 px-4 rounded-2xl border flex-row items-center justify-between ${
                    isTopicDropdownOpen
                      ? 'bg-primary border-secondary'
                      : 'bg-primary border-black-200'
                  }`}
                >
                  <View className='flex-row items-center flex-1 mr-3'>
                    <Ionicons
                      name={selectedTopic?.icon}
                      size={20}
                      color={isTopicDropdownOpen ? '#FFA001' : '#CDCDE0'}
                    />
                    <View className='ml-3 flex-1'>
                      <Text
                        className='text-sm text-white font-psemibold'
                        numberOfLines={1}
                      >
                        {selectedTopic?.name || 'Select topic'}
                      </Text>
                    </View>
                  </View>
                  <Ionicons
                    name={isTopicDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color='#CDCDE0'
                  />
                </TouchableOpacity>

                {isTopicDropdownOpen ? (
                  <View className='w-full mt-2 rounded-2xl border border-black-200 bg-primary max-h-56 overflow-hidden'>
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
                            className={`px-4 py-3 ${!isLast ? 'border-b border-black-200' : ''} ${isSelected ? 'bg-black-200' : 'bg-primary'}`}
                          >
                            <View className='flex-row items-center justify-between'>
                              <View className='flex-row items-center flex-1 mr-2'>
                                <Ionicons
                                  name={topic.icon}
                                  size={18}
                                  color={isSelected ? '#FFA001' : '#CDCDE0'}
                                />
                                <View className='ml-3 flex-1'>
                                  <Text
                                    className={`text-sm font-pmedium ${
                                      isSelected
                                        ? 'text-secondary'
                                        : 'text-white'
                                    }`}
                                    numberOfLines={1}
                                  >
                                    {topic.name || 'Unnamed topic'}
                                  </Text>
                                </View>
                              </View>
                              {isSelected ? (
                                <Ionicons
                                  name='checkmark-circle'
                                  size={18}
                                  color='#FFA001'
                                />
                              ) : null}
                            </View>
                          </TouchableOpacity>
                        )
                      })}
                    </ScrollView>
                  </View>
                ) : null}
              </View>
            ) : null}
            {!isTopicsLoading &&
            topics.length > 0 &&
            selectedTopic &&
            selectedTopic.description ? (
              <View className='mt-3 rounded-2xl bg-primary border border-black-200 px-3 py-2.5'>
                <Text
                  className='text-xs text-gray-100 leading-5'
                  numberOfLines={3}
                >
                  {selectedTopic.description}
                </Text>
              </View>
            ) : null}
          </View>

          <View className='mt-6 rounded-3xl border border-black-200 bg-black-100 p-4'>
            <View className='flex-row items-center mb-2'>
              <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2'>
                <Ionicons name='text-outline' size={14} color='#CDCDE0' />
              </View>
              <Text className='text-base text-white font-psemibold'>Title</Text>
            </View>
            <View className='rounded-2xl border border-black-200 bg-primary mt-2'>
              <TextInput
                className='text-white px-4 py-4 font-psemibold text-base'
                value={form.title}
                placeholder='Enter title here'
                placeholderTextColor='#7B7B8B'
                onChangeText={(value) =>
                  setForm((current) => ({ ...current, title: value }))
                }
              />
            </View>
            <View className='flex-row items-center justify-between mt-2'>
              <Text className='text-xs text-gray-100'>
                Keep it concise and specific.
              </Text>
              <Text className='text-xs text-gray-100 font-pmedium'>
                {form.title.trim().length} chars
              </Text>
            </View>
          </View>

          <View className='mt-5 rounded-3xl border border-black-200 bg-black-100 p-4'>
            <View className='flex-row items-center justify-between'>
              <View className='flex-row items-center'>
                <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2'>
                  <Ionicons name='layers-outline' size={14} color='#CDCDE0' />
                </View>
                <Text className='text-base text-white font-psemibold'>
                  Content Blocks
                </Text>
              </View>
              <Text className='text-xs text-gray-100 font-pmedium'>
                {blocks.length}
              </Text>
            </View>
            <Text className='text-xs text-gray-100 mt-1'>
              Use the inline toolbar in each text block to style content.
            </Text>

            <View className='mt-4'>
              {blocks.map((block, index) => {
                return (
                  <View
                    key={block.id}
                    className={`mb-3 rounded-2xl border overflow-hidden ${
                      activeBlockId === block.id
                        ? 'border-secondary'
                        : 'border-black-200'
                    } bg-primary`}
                  >
                    <View className='flex-row items-center justify-between px-3 py-3 border-b border-black-200'>
                      <View className='flex-row items-center flex-1 mr-3'>
                        <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2'>
                          <Ionicons
                            name={getBlockTypeIconName(block.type)}
                            size={14}
                            color='#CDCDE0'
                          />
                        </View>
                        <Text className='text-xs text-gray-100 font-pmedium mr-2'>
                          Block {index + 1}
                        </Text>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            setActiveBlockId(block.id)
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
                      </View>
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
                          <View>
                            <CreateVideoPreview uri={block.video.uri} />
                            <Text
                              className='text-xs text-gray-100 mt-2'
                              numberOfLines={2}
                            >
                              {block.video?.fileName ||
                                block.video?.uri?.split('/').pop() ||
                                'media'}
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
                          <RichTextBlockEditor
                            value={block.content}
                            type={block.type}
                            placeholder={getTextBlockPlaceholder(block.type)}
                            onFocus={() => setActiveBlockId(block.id)}
                            onChange={(nextContent) =>
                              onTextBlockChange(block.id, nextContent)
                            }
                          />
                        </View>
                      </View>
                    )}
                  </View>
                )
              })}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={addBlockAtEnd}
                className='mt-2 mb-1 w-full h-12 rounded-2xl border border-dashed border-secondary bg-primary flex-row justify-center items-center'
              >
                <Ionicons name='add-circle-outline' size={16} color='#FF9C01' />
                <Text className='ml-1 text-sm text-secondary font-psemibold'>
                  Add block
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View className='mt-6 rounded-3xl border border-black-200 bg-black-100 p-4'>
            <View className='flex-row items-start'>
              <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2 mt-0.5'>
                <Ionicons
                  name='shield-checkmark-outline'
                  size={14}
                  color='#CDCDE0'
                />
              </View>
              <Text className='text-xs text-gray-100 flex-1 leading-5'>
                Your post will be submitted to moderation before it appears in
                the feed.
              </Text>
            </View>

            <CustomButton
              title='Submit For Review'
              handlePress={submit}
              containerStyles='mt-4'
              isLoading={isSubmitting}
            />
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Create
