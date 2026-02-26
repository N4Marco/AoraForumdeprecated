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
import { useEffect, useMemo, useState } from 'react'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import Toast from 'react-native-toast-message'

import CustomButton from '../../components/CustomButton'
import { icons } from '../../constants'
import {
  buildPostContentHTML,
  getTopics,
  submitPostForReview,
  uploadPostMedias
} from '../../lib/appwrite'

const ALLOWED_MEDIA_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'mp4'])
const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'video/mp4'
])

const COLOR_PRESETS = [
  { key: 'default', label: 'Default', value: 'default', hex: '#FFFFFF' },
  { key: 'blue', label: 'Blue', value: 'blue', hex: '#60A5FA' },
  { key: 'red', label: 'Red', value: 'red', hex: '#F87171' },
  { key: 'purple', label: 'Purple', value: 'purple', hex: '#C084FC' },
  { key: 'yellow', label: 'Yellow', value: 'yellow', hex: '#FDE047' }
]

const createParagraphBlock = () => ({
  id: `p-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
  type: 'paragraph',
  content: [
    {
      text: '',
      bold: false,
      italic: false,
      color: 'default'
    }
  ]
})

const getMediaLabel = (asset = {}, index = 0) => {
  if (asset.fileName) return asset.fileName
  if (asset.name) return asset.name
  return `media-${index + 1}`
}

const getAssetExtension = (asset = {}) => {
  const candidates = [asset.fileName, asset.name, asset.uri]
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue
    const clean = candidate.split('?')[0]
    const dotIndex = clean.lastIndexOf('.')
    if (dotIndex < 0) continue
    return clean.slice(dotIndex + 1).toLowerCase()
  }
  return ''
}

const isAllowedMedia = (asset = {}) => {
  const extension = getAssetExtension(asset)
  if (ALLOWED_MEDIA_EXTENSIONS.has(extension)) return true

  const mimeType = String(asset.mimeType || asset.type || '').toLowerCase()
  return ALLOWED_MEDIA_MIME_TYPES.has(mimeType)
}

const isImageMedia = (asset = {}) => {
  const mimeType =
    typeof asset.mimeType === 'string'
      ? asset.mimeType
      : typeof asset.type === 'string'
        ? asset.type
        : ''
  if (mimeType) return mimeType.startsWith('image/')

  const uri = typeof asset.uri === 'string' ? asset.uri.toLowerCase() : ''
  return (
    uri.endsWith('.jpg') ||
    uri.endsWith('.jpeg') ||
    uri.endsWith('.png') ||
    uri.endsWith('.webp') ||
    uri.endsWith('.gif') ||
    uri.endsWith('.heic') ||
    uri.endsWith('.heif')
  )
}

const getParagraphSegment = (block = {}) => {
  const firstSegment = Array.isArray(block.content) ? block.content[0] : null
  if (firstSegment && typeof firstSegment === 'object') {
    return {
      text: typeof firstSegment.text === 'string' ? firstSegment.text : '',
      bold: Boolean(firstSegment.bold),
      italic: Boolean(firstSegment.italic),
      color:
        typeof firstSegment.color === 'string' ? firstSegment.color : 'default'
    }
  }

  return {
    text: '',
    bold: false,
    italic: false,
    color: 'default'
  }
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
  const [form, setForm] = useState({
    title: '',
    medias: []
  })
  const [paragraphBlocks, setParagraphBlocks] = useState(() => [
    createParagraphBlock()
  ])
  const [activeParagraphId, setActiveParagraphId] = useState('')

  const selectedTopic =
    topics.find((topic) => topic.$id === selectedTopicId) || topics[0]

  const activeParagraph = useMemo(
    () =>
      paragraphBlocks.find((paragraph) => paragraph.id === activeParagraphId) ||
      paragraphBlocks[0] ||
      null,
    [activeParagraphId, paragraphBlocks]
  )
  const activeParagraphSegment = activeParagraph
    ? getParagraphSegment(activeParagraph)
    : null

  useEffect(() => {
    if (!activeParagraphId && paragraphBlocks[0]) {
      setActiveParagraphId(paragraphBlocks[0].id)
      return
    }

    const isActiveMissing = !paragraphBlocks.some(
      (paragraph) => paragraph.id === activeParagraphId
    )
    if (isActiveMissing && paragraphBlocks[0]) {
      setActiveParagraphId(paragraphBlocks[0].id)
    }
  }, [activeParagraphId, paragraphBlocks])

  useEffect(() => {
    let mounted = true

    const fetchTopics = async () => {
      setIsTopicsLoading(true)
      try {
        const topicRows = await getTopics()
        if (!mounted) return

        setTopics(topicRows)
        setSelectedTopicId((current) => current || topicRows[0]?.$id || '')
      } catch (error) {
        if (!mounted) return
        setTopics([])
        setSelectedTopicId('')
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

  const updateParagraphById = (paragraphId, updater) => {
    setParagraphBlocks((current) =>
      current.map((paragraph) => {
        if (paragraph.id !== paragraphId) return paragraph
        const nextParagraph = updater(paragraph)
        return nextParagraph || paragraph
      })
    )
  }

  const updateActiveParagraphStyle = (field, nextValue) => {
    if (!activeParagraph) return

    updateParagraphById(activeParagraph.id, (paragraph) => {
      const currentSegment = getParagraphSegment(paragraph)
      return {
        ...paragraph,
        content: [
          {
            ...currentSegment,
            [field]:
              typeof nextValue === 'function'
                ? nextValue(currentSegment[field])
                : nextValue
          }
        ]
      }
    })
  }

  const addParagraph = () => {
    const newParagraph = createParagraphBlock()
    setParagraphBlocks((current) => [...current, newParagraph])
    setActiveParagraphId(newParagraph.id)
  }

  const removeParagraph = (paragraphId) => {
    setParagraphBlocks((current) => {
      if (current.length === 1) {
        return current.map((paragraph) => {
          if (paragraph.id !== paragraphId) return paragraph
          const currentSegment = getParagraphSegment(paragraph)
          return {
            ...paragraph,
            content: [
              {
                ...currentSegment,
                text: ''
              }
            ]
          }
        })
      }

      return current.filter((paragraph) => paragraph.id !== paragraphId)
    })
  }

  const onParagraphChange = (paragraphId, text) => {
    updateParagraphById(paragraphId, (paragraph) => {
      const currentSegment = getParagraphSegment(paragraph)
      return {
        ...paragraph,
        content: [
          {
            ...currentSegment,
            text
          }
        ]
      }
    })
  }

  const openMediaPicker = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: 8
    })

    if (result.canceled || !result.assets?.length) {
      Toast.show({
        type: 'info',
        text1: 'Info',
        text2: 'No media selected'
      })
      return
    }

    const validAssets = result.assets.filter((asset) => isAllowedMedia(asset))
    const rejectedCount = result.assets.length - validAssets.length

    if (validAssets.length === 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid file type',
        text2: 'Only jpg, jpeg, png, gif, and mp4 are allowed'
      })
      return
    }

    setForm((current) => ({
      ...current,
      medias: [...current.medias, ...validAssets]
    }))

    Toast.show({
      type: rejectedCount > 0 ? 'info' : 'success',
      text1: 'Info',
      text2:
        rejectedCount > 0
          ? `${validAssets.length} valid selected, ${rejectedCount} skipped (jpg/jpeg/png/gif/mp4 only)`
          : `${validAssets.length} media selected`
    })
  }

  const removeMedia = (index) => {
    setForm((current) => ({
      ...current,
      medias: current.medias.filter((_, mediaIndex) => mediaIndex !== index)
    }))
  }

  const buildRawContentBlocks = (uploadedMedias = []) => {
    const paragraphRawBlocks = paragraphBlocks
      .map((paragraph) => {
        const segment = getParagraphSegment(paragraph)
        const text = segment.text.trim()
        if (!text) return null

        return {
          type: 'paragraph',
          content: [
            {
              text,
              bold: Boolean(segment.bold),
              italic: Boolean(segment.italic),
              color: segment.color || 'default'
            }
          ]
        }
      })
      .filter(Boolean)

    const imageBlocks = uploadedMedias
      .filter((media) => media?.type === 'image' && media?.fileId)
      .map((media) => ({
        type: 'image',
        fileId: media.fileId
      }))

    return {
      blocks: [...paragraphRawBlocks, ...imageBlocks]
    }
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
      const uploadedMedias =
        form.medias.length > 0 ? await uploadPostMedias(form.medias) : []
      const contentRaw = buildRawContentBlocks(uploadedMedias)
      if (!contentRaw.blocks.length) {
        Toast.show({
          type: 'error',
          text1: 'Content is required',
          text2: 'Write at least one paragraph or add an image.'
        })
        return
      }

      const contentHTML = buildPostContentHTML(contentRaw)
      const mediaUrls = uploadedMedias.map((media) => media.url).filter(Boolean)

      await submitPostForReview({
        title,
        contentRaw,
        contentHTML,
        topicId,
        medias: mediaUrls
      })

      Toast.show({
        type: 'success',
        text1: 'Submitted',
        text2: 'Post sent for moderation review'
      })

      const initialParagraph = createParagraphBlock()
      setSelectedTopicId(topics[0]?.$id ?? '')
      setParagraphBlocks([initialParagraph])
      setActiveParagraphId(initialParagraph.id)
      setForm({
        title: '',
        medias: []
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
        <ScrollView
          className='px-4 py-6'
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
        >
          <Text className='text-2xl text-white font-psemibold'>
            Create Discussion
          </Text>
          <Text className='text-sm text-gray-100 mt-1'>
            Block editor mode: contentRaw is saved as JSON blocks.
          </Text>

          <View className='mt-7'>
            <Text className='text-base text-gray-100 font-pmedium'>Topic</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className='mt-3'
              contentContainerStyle={{
                paddingRight: 16
              }}
            >
              {isTopicsLoading ? (
                <View className='h-10 px-4 rounded-full bg-black-100 border border-black-200 flex-row items-center'>
                  <ActivityIndicator size='small' color='#CDCDE0' />
                  <Text className='text-sm text-gray-100 font-pmedium ml-2'>
                    Loading topics...
                  </Text>
                </View>
              ) : null}

              {!isTopicsLoading && topics.length === 0 ? (
                <View className='h-10 px-4 rounded-full bg-black-100 border border-black-200 justify-center'>
                  <Text className='text-sm text-gray-100 font-pmedium'>
                    No topic available
                  </Text>
                </View>
              ) : null}

              {topics.map((topic) => {
                const isSelected = topic.$id === selectedTopicId
                return (
                  <TouchableOpacity
                    key={topic.$id}
                    activeOpacity={0.7}
                    onPress={() => setSelectedTopicId(topic.$id)}
                    className={`mr-3 px-4 py-2 rounded-full border ${
                      isSelected
                        ? 'bg-secondary border-secondary'
                        : 'bg-black-100 border-black-200'
                    }`}
                  >
                    <Text
                      className={`text-sm ${
                        isSelected ? 'text-primary' : 'text-white'
                      } font-pmedium`}
                    >
                      {topic.icon} {topic.name}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
            {!isTopicsLoading && topics.length > 0 ? (
              <Text className='text-xs text-gray-100 mt-3'>
                {selectedTopic.description}
              </Text>
            ) : null}
          </View>

          <View className='mt-7'>
            <Text className='text-base text-gray-100 font-pmedium'>Title</Text>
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

          <View className='mt-7'>
            <View className='flex-row items-center justify-between'>
              <Text className='text-base text-gray-100 font-pmedium'>
                Content Blocks
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={addParagraph}
                className='px-3 py-1.5 rounded-full bg-black-100 border border-black-200'
              >
                <Text className='text-xs text-secondary font-psemibold'>
                  + Paragraph
                </Text>
              </TouchableOpacity>
            </View>
            <Text className='text-xs text-gray-100 mt-1'>
              {'contentRaw.blocks => paragraph blocks + image blocks'}
            </Text>

            <View className='flex-row flex-wrap mt-3'>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  updateActiveParagraphStyle('bold', (current) => !current)
                }
                className={`mr-2 mb-2 px-3 py-2 rounded-full border ${
                  activeParagraphSegment?.bold
                    ? 'bg-secondary border-secondary'
                    : 'bg-black-100 border-black-200'
                }`}
              >
                <Text
                  className={`text-xs font-psemibold ${
                    activeParagraphSegment?.bold ? 'text-primary' : 'text-white'
                  }`}
                >
                  B
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  updateActiveParagraphStyle('italic', (current) => !current)
                }
                className={`mr-2 mb-2 px-3 py-2 rounded-full border ${
                  activeParagraphSegment?.italic
                    ? 'bg-secondary border-secondary'
                    : 'bg-black-100 border-black-200'
                }`}
              >
                <Text
                  className={`text-xs italic ${
                    activeParagraphSegment?.italic
                      ? 'text-primary'
                      : 'text-white'
                  }`}
                >
                  I
                </Text>
              </TouchableOpacity>

              {COLOR_PRESETS.map((colorPreset) => {
                const isSelected =
                  activeParagraphSegment?.color === colorPreset.value
                return (
                  <TouchableOpacity
                    key={colorPreset.key}
                    activeOpacity={0.7}
                    onPress={() =>
                      updateActiveParagraphStyle('color', colorPreset.value)
                    }
                    className={`mr-2 mb-2 px-3 py-2 rounded-full border ${
                      isSelected
                        ? 'bg-secondary border-secondary'
                        : 'bg-black-100 border-black-200'
                    }`}
                  >
                    <Text
                      className={`text-xs ${isSelected ? 'text-primary' : ''}`}
                      style={{
                        color: isSelected ? '#161622' : colorPreset.hex
                      }}
                    >
                      {colorPreset.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <View className='mt-2'>
              {paragraphBlocks.map((paragraph, index) => {
                const isActive = paragraph.id === activeParagraphId
                const paragraphSegment = getParagraphSegment(paragraph)
                return (
                  <View
                    key={paragraph.id}
                    className={`mb-3 border-2 rounded-2xl ${
                      isActive
                        ? 'border-secondary bg-black-100'
                        : 'border-black-200 bg-black-100'
                    }`}
                  >
                    <View className='flex-row items-center justify-between px-3 pt-3'>
                      <Text className='text-xs text-gray-100'>
                        Paragraph {index + 1}
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => removeParagraph(paragraph.id)}
                      >
                        <Text className='text-xs text-secondary font-pmedium'>
                          Remove
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      className='px-4 py-3 min-h-[120px]'
                      value={paragraphSegment.text}
                      placeholder='Write paragraph content...'
                      placeholderTextColor='#7B7B8B'
                      multiline
                      textAlignVertical='top'
                      onFocus={() => setActiveParagraphId(paragraph.id)}
                      onChangeText={(value) =>
                        onParagraphChange(paragraph.id, value)
                      }
                      style={{
                        color: colorValueToHex(paragraphSegment.color),
                        fontWeight: paragraphSegment.bold ? '600' : '400',
                        fontStyle: paragraphSegment.italic ? 'italic' : 'normal'
                      }}
                    />
                  </View>
                )
              })}
            </View>
          </View>

          <View className='mt-7'>
            <Text className='text-base text-gray-100 font-pmedium'>Medias</Text>
            <Text className='text-xs text-gray-100 mt-1'>
              Accepted formats: jpg, jpeg, png, gif, mp4
            </Text>
            <Text className='text-xs text-gray-100 mt-1'>
              Uploaded image medias are added to contentRaw as image blocks.
            </Text>
            <TouchableOpacity
              onPress={openMediaPicker}
              className='w-full h-16 px-4 bg-black-100 rounded-2xl justify-center items-center border-2 border-black-200 flex-row mt-3'
            >
              <Image
                source={icons.upload}
                resizeMode='contain'
                className='w-5 h-5 mr-2'
              />
              <Text className='text-sm text-gray-100'>
                {form.medias.length > 0
                  ? `Add more medias (${form.medias.length})`
                  : 'Choose medias'}
              </Text>
            </TouchableOpacity>

            {form.medias.map((media, index) => (
              <View
                key={`${media.assetId ?? media.uri ?? 'media'}-${index}`}
                className='mt-3 bg-black-100 border border-black-200 rounded-xl p-3 flex-row items-center'
              >
                {isImageMedia(media) ? (
                  <Image
                    source={{ uri: media.uri }}
                    className='w-14 h-14 rounded-lg'
                    resizeMode='cover'
                  />
                ) : (
                  <View className='w-14 h-14 rounded-lg bg-black-200 justify-center items-center'>
                    <Text className='text-xs text-gray-100 font-pmedium'>
                      VIDEO
                    </Text>
                  </View>
                )}
                <View className='flex-1 ml-3'>
                  <Text
                    className='text-white text-sm font-pmedium'
                    numberOfLines={1}
                  >
                    {getMediaLabel(media, index)}
                  </Text>
                  <Text className='text-xs text-gray-100' numberOfLines={1}>
                    {media.mimeType || media.type || 'unknown'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => removeMedia(index)}>
                  <Text className='text-xs text-secondary font-pmedium'>
                    Remove
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <CustomButton
            title='Submit For Review'
            handlePress={submit}
            containerStyles='mt-8 mb-10'
            isLoading={isSubmitting}
          />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Create
