import {
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Ionicons } from '@expo/vector-icons'
import { VideoView, useVideoPlayer } from 'expo-video'

import CustomButton from '../../components/CustomButton'
import HelpPopover from '../../components/HelpPopover'
import RichTextBlockEditor from '../../components/RichTextBlockEditor'
import { getTopics, submitPostForReview } from '../../lib/appwrite'
import useAppwrite from '../../lib/useAppwrite'
import { useTopic } from '../../hooks/useTopic'
import { useGlobalContext } from '../../hooks/GlobalProvider'
import {
  BLOCK_TYPE_OPTIONS,
  buildRawContentSubmitPayload,
  createTextSegment,
  getBlockTypeIcon,
  getBlockTypeLabel,
  getBlockTypePlaceholder,
  parseContentRaw,
  sanitizeSegments
} from '../../utils/contentRaw'

// Draft for big brain
// {
//   "blocks":
//     [
//       {
//         "type":"image",
//         "fileId":"69b036c50018c128b472"},
//       {
//         "type":"video",
//         "fileId":"69b036c60014e484c6cb"
//       },
//       {
//         "type":"paragraph",
//         "content":
//         [
//           {
//             "text":"Then video",
//             "bold":false,
//             "italic":false,
//             "color":"default"
//           }
//         ]
//       }
//     ]
// }

const createBlock = (type = 'paragraph') => ({
  id: `b-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
  type,
  content: type === 'paragraph' ? [createTextSegment('')] : [],
  image: null,
  video: null
})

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
  const { isLoggedIn } = useGlobalContext()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const {
    data: serverTopics,
    isLoading: isTopicsLoading,
    refetch: refetchTopics
  } = useAppwrite(getTopics)
  const { localTopics } = useTopic(serverTopics)

  const [isTopicLoading, setIsTopicLoading] = useState(false)
  const [isTopicDesVisible, setIsTopicDesVisible] = useState(false)
  const [isTopicDropdownOpen, setIsTopicDropdownOpen] = useState(false)

  const [localPostTitle, setLocalPostTitle] = useState('')
  const [localBlocks, setLocalBlocks] = useState(() => [
    createBlock('paragraph')
  ])

  const [activeBlockId, setActiveBlockId] = useState(null)
  const [activeTypeMenuId, setActiveTypeMenuId] = useState(null)
  const [selectedTopic, setSelectedTopic] = useState(null)

  useEffect(() => {
    setSelectedTopic(localTopics[0] ?? null)
  }, [localTopics])

  useEffect(() => {
    if (!localBlocks.length) return
    const hasActiveBlock = localBlocks.some(
      (block) => block.id === activeBlockId
    )
    if (hasActiveBlock) return

    setActiveBlockId(localBlocks[0].id ?? null)
  }, [activeBlockId, localBlocks])

  useEffect(() => {
    if (!isTopicDropdownOpen) return
    setIsTopicDesVisible(false)
  }, [isTopicDropdownOpen])

  const toggleTopicDropdown = () => {
    setIsTopicDesVisible(false)
    setIsTopicDropdownOpen((current) => !current)
  }

  const handleSelectTopic = (topic) => {
    setSelectedTopic(topic)
    setIsTopicDropdownOpen(false)
    setIsTopicDesVisible(false)
  }

  const toggleTopicDescription = () => {
    setIsTopicDesVisible((current) => !current)
  }

  const updateBlock = (blockId, updater) => {
    setLocalBlocks((current) =>
      current.map((block) => {
        if (block.id !== blockId) return block
        const nextBlock = updater(block)
        return nextBlock ?? block
      })
    )
  }

  const insertBlockAtIndex = (insertIndex) => {
    const newBlock = createBlock('paragraph')
    setLocalBlocks((current) => {
      const safeIndex = Math.max(0, Math.min(insertIndex, current.length))
      const nextBlocks = [...current]
      nextBlocks.splice(safeIndex, 0, newBlock)
      return nextBlocks
    })
    setActiveBlockId(newBlock.id)
    setActiveTypeMenuId(null)
  }

  const addBlockAtEnd = () => {
    insertBlockAtIndex(localBlocks.length)
  }

  const removeBlock = (blockId) => {
    setLocalBlocks((current) => {
      if (current.length === 1) {
        const resetBlock = createBlock('paragraph')
        setActiveBlockId(resetBlock.id)
        return [resetBlock]
      }
      return current.filter((block) => block.id !== blockId)
    })
    setActiveBlockId(localBlocks[localBlocks.length - 2]?.id ?? null)
    setActiveTypeMenuId((current) => (current === blockId ? null : current))
  }

  const updateBlockType = (blockId, nextType) => {
    if (!BLOCK_TYPE_OPTIONS.some((option) => option.key === nextType)) return

    updateBlock(blockId, (block) => {
      if (block.type === nextType) return block

      if (nextType === 'image' || nextType === 'video') {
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
        content:
          nextType === 'paragraph'
            ? [createTextSegment('')]
            : sanitizeSegments(block.content),
        image: null,
        video: null
      }
    })

    setActiveBlockId(blockId)
    setActiveTypeMenuId(null)
  }

  const updateBlockPosition = (fromIndex, toIndex) => {
    setLocalBlocks((current) => {
      const nextBlocks = [...current]
      const [movedBlock] = nextBlocks.splice(fromIndex, 1)
      nextBlocks.splice(toIndex, 0, movedBlock)
      return nextBlocks
    })
  }

  const onTextBlockChange = (blockId, nextContent = []) => {
    updateBlock(blockId, (block) => {
      if (!(block.type === 'paragraph')) return block
      return {
        ...block,
        content: sanitizeSegments(nextContent)
      }
    })
    setActiveBlockId(blockId)
  }

  const pickImageForBlock = async (blockId) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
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
        text2: error.message
      })
    }
  }

  const removeVideoFromBlock = (blockId) => {
    updateBlock(blockId, (block) => ({
      ...block,
      video: null
    }))
  }

  const submit = async () => {
    const formattedTitle = localPostTitle.trim()

    if (formattedTitle !== localPostTitle) {
      Toast.show({
        type: 'info',
        text1: 'Formatted value',
        text2: 'Title spacing has been cleaned.'
      })
      setLocalPostTitle(formattedTitle)
    }

    if (!formattedTitle) {
      Toast.show({
        type: 'error',
        text1: 'Invalid format',
        text2: 'Title is required'
      })
      return
    }

    const hasWhitespaceOnlyTextBlock = localBlocks.some((block) => {
      if (block.type !== 'paragraph') return false
      const segments = sanitizeSegments(block.content)
      const text = segments.map((segment) => segment.text).join('')
      return text.length === 0 || text.trim() === ''
    })

    if (hasWhitespaceOnlyTextBlock) {
      Toast.show({
        type: 'error',
        text1: 'Invalid format',
        text2: 'Text blocks cannot contain only whitespace.'
      })
      return
    }

    if (!isLoggedIn) {
      router.push('/sign-in')
      return
    }

    setIsSubmitting(true)
    try {
      const { contentRaw, mediaQueue } = buildRawContentSubmitPayload([
        ...localBlocks
      ])
      const contentRawParsed = parseContentRaw(contentRaw)
      const hasParagraphBlock = contentRawParsed.blocks.some(
        (block) => block.type === 'paragraph'
      )

      if (!hasParagraphBlock) {
        Toast.show({
          type: 'error',
          text1: 'Content is required',
          text2: 'Write at least one paragraph before submitting.'
        })
        return
      }

      await submitPostForReview({
        title: formattedTitle,
        contentRaw,
        topicId: selectedTopic.$id,
        medias: mediaQueue
      })

      Toast.show({
        type: 'success',
        text1: 'Submitted',
        text2: 'Post sent for moderation review'
      })

      const resetBlock = createBlock('paragraph')
      setSelectedTopic(localTopics[0])
      setIsTopicDropdownOpen(false)
      setIsTopicDesVisible(false)
      setLocalBlocks([resetBlock])
      setActiveBlockId(resetBlock.id)
      setActiveTypeMenuId(null)
      setLocalPostTitle('')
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

  const onRefresh = () => {
    setIsTopicLoading(true)
    refetchTopics().finally(() => setIsTopicLoading(false))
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
          keyboardOpeningTime={0}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isTopicLoading} onRefresh={onRefresh} />
          }
        >
          <View className='flex-row items-end px-3 pb-2'>
            <View className='w-10 h-10 rounded-xl bg-secondary items-center justify-center mr-3'>
              <Ionicons name='create-outline' size={19} color='#161622' />
            </View>
            <Text className='text-2xl text-white font-psemibold underline'>
              Create Post
            </Text>
          </View>

          <View className='mt-3 rounded-3xl border border-black-200 bg-black-100 px-4 py-4'>
            <View className='flex-row items-center mb-2'>
              <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2'>
                <Ionicons name='pricetags-outline' size={15} color='#CDCDE0' />
              </View>
              <Text className='text-base text-white font-psemibold'>Topic</Text>
            </View>
            {isTopicsLoading ? (
              <View className='w-full'>
                <View className='w-full h-14 rounded-2xl bg-black-200 mb-2' />
                <View className='w-2/3 h-4 rounded-lg bg-black-200' />
              </View>
            ) : (
              <View className='w-full'>
                <View className='w-full flex-row items-start'>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={toggleTopicDropdown}
                    className={`flex-1 py-3 px-4 rounded-2xl border flex-row items-center justify-between ${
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
                          {selectedTopic?.name}
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name={isTopicDropdownOpen ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color='#CDCDE0'
                    />
                  </TouchableOpacity>

                  <View className='ml-2'>
                    <HelpPopover
                      disabled={!selectedTopic?.description}
                      message={selectedTopic?.description}
                      onToggle={toggleTopicDescription}
                      visible={isTopicDesVisible}
                    />
                  </View>
                </View>

                {isTopicDropdownOpen ? (
                  <View className='w-full mt-2 rounded-2xl border border-black-200 bg-primary max-h-56 overflow-hidden'>
                    <ScrollView nestedScrollEnabled>
                      {localTopics.map((topic, index) => {
                        const isSelected = topic.$id === selectedTopic?.$id
                        const isLast = index === localTopics.length - 1
                        return (
                          <TouchableOpacity
                            key={topic.$id}
                            activeOpacity={0.7}
                            onPress={() => handleSelectTopic(topic)}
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
                                    {topic.name}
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
            )}
          </View>

          <View className='mt-3 rounded-3xl border border-black-200 bg-black-100 p-4'>
            <View className='flex-row justify-between items-center'>
              <View className='flex-row items-center'>
                <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2'>
                  <Ionicons name='text-outline' size={14} color='#CDCDE0' />
                </View>
                <Text className='text-base text-white font-psemibold'>
                  Title
                </Text>
              </View>
              <Text className='text-xs text-gray-100 font-pmedium'>
                {localPostTitle.length} chars
              </Text>
            </View>
            <View className='rounded-2xl border border-black-200 bg-primary mt-2'>
              <TextInput
                className='text-white px-4 py-3 font-psemibold text-base'
                value={localPostTitle}
                placeholder='Enter title here'
                placeholderTextColor='#7B7B8B'
                onChangeText={(value) => setLocalPostTitle(value)}
                onBlur={() => {
                  const formattedTitle = localPostTitle.trim()
                  if (formattedTitle === localPostTitle) return

                  Toast.show({
                    type: 'info',
                    text1: 'Formatted value',
                    text2: 'Title spacing has been cleaned.'
                  })
                  setLocalPostTitle(formattedTitle)
                }}
              />
            </View>
          </View>

          <View className='mt-3 rounded-3xl border border-black-200 bg-black-100 p-4'>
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
                {localBlocks.length}
              </Text>
            </View>

            <View className='mt-4'>
              {localBlocks.map((block, index) => {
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
                      <View className='flex-row items-center mr-3'>
                        <View className='w-7 h-7 rounded-lg bg-black-200 items-center justify-center mr-2'>
                          <Ionicons
                            name={getBlockTypeIcon(block.type)}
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

                      {/* Move btns */}
                      <TouchableOpacity
                        disabled={index === 0}
                        onPress={() => updateBlockPosition(index, index - 1)}
                        className={`px-2 py-1.5 rounded-full border border-black-200 bg-black-200 mr-2 ${
                          index === 0 ? 'opacity-50' : ''
                        }`}
                      >
                        <Ionicons
                          name='arrow-up'
                          size={12}
                          color={index === 0 ? '#7B7B8B' : '#FFFFFF'}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={index === localBlocks.length - 1}
                        onPress={() => updateBlockPosition(index, index + 1)}
                        className={`px-2 py-1.5 rounded-full border border-black-200 bg-black-200 mr-2 ${
                          index === localBlocks.length - 1 ? 'opacity-50' : ''
                        }`}
                      >
                        <Ionicons
                          name='arrow-down'
                          size={12}
                          color={
                            index === localBlocks.length - 1
                              ? '#7B7B8B'
                              : '#FFFFFF'
                          }
                        />
                      </TouchableOpacity>

                      {/* Remove btn */}
                      <TouchableOpacity
                        disabled={localBlocks.length <= 1}
                        onPress={() => removeBlock(block.id)}
                      >
                        <Text
                          className={`text-xs text-secondary font-pmedium ${localBlocks.length <= 1 ? 'opacity-50' : ''}`}
                        >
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
                            className='w-full h-80 rounded-xl'
                            resizeMode='cover'
                          />
                        ) : (
                          <View className='w-full h-80 rounded-xl border border-dashed border-black-200 bg-black-200 justify-center items-center'>
                            <Text className='text-xs text-gray-100'>
                              No picture selected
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
                                ? 'Replace picture'
                                : 'Choose picture'}
                            </Text>
                          </TouchableOpacity>
                          {block.image?.uri ? (
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => removeImageFromBlock(block.id)}
                              className='px-3 py-2 rounded-full border border-black-200 bg-black-200'
                            >
                              <Text className='text-xs text-secondary font-pmedium'>
                                Remove picture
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
                          <View className='w-full h-80 rounded-xl border border-dashed border-black-200 bg-black-200 justify-center items-center'>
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
                        <View className='border rounded-xl border-black-200 bg-black-100'>
                          <RichTextBlockEditor
                            value={block.content}
                            placeholder={getBlockTypePlaceholder(block.type)}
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

          <View className='mt-3 rounded-3xl border border-black-200 bg-black-100 px-4 py-4'>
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
              containerStyles='mt-2'
              isLoading={isSubmitting}
            />
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

export default Create
