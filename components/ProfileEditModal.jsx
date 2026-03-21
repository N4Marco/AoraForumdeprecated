import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { useEffect, useState } from 'react'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import Toast from 'react-native-toast-message'
import useBottomSheetMotion from '../hooks/useBottomSheetMotion'

const SEX_OPTIONS = [
  {
    value: 'MALE',
    icon: 'gender-male',
    color: '#60A5FA'
  },
  {
    value: 'FEMALE',
    icon: 'gender-female',
    color: '#F472B6'
  },
  {
    value: 'OTHER',
    icon: 'gender',
    color: '#A1A1AA'
  },
  {
    value: 'SECRET',
    icon: 'incognito',
    color: '#A1A1AA'
  }
]

const createLocalDraftState = (user = {}) => ({
  email: user?.email ?? '',
  phone: user?.phone ?? '',
  dateOfBirth: user?.dateOfBirth ?? '',
  sex: user?.sex ?? '',
  gameAccountID: user?.gameAccountID ?? '',
  bio: user?.bio ?? '',
  password: ''
})

const ProfileEditModal = ({
  visible,
  onClose,
  user,
  onSubmitUpdate,
  submittingField
}) => {
  const [localDraft, setLocalDraft] = useState(createLocalDraftState(user))
  const { mounted, translateY, backdropOpacity, open, close } =
    useBottomSheetMotion({ initialOffset: 340 })

  useEffect(() => {
    if (!visible) return
    setLocalDraft(createLocalDraftState(user))
  }, [visible, user])

  useEffect(() => {
    if (visible) {
      open()
      return
    }

    close()
  }, [close, open, visible])

  const rows = [
    {
      key: 'email',
      label: 'Email',
      keyboardType: 'email-address',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'phone',
      label: 'Phone',
      keyboardType: 'phone-pad',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'dateOfBirth',
      label: 'Date of birth',
      keyboardType: 'default',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'sex',
      label: 'Sex',
      type: 'select'
    },
    {
      key: 'gameAccountID',
      label: 'Game account ID',
      keyboardType: 'default',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'bio',
      label: 'Bio',
      keyboardType: 'default',
      autoCapitalize: 'sentences',
      secureTextEntry: false,
      multiline: true,
      maxLength: 256,
      numberOfLines: 4
    },
    {
      key: 'password',
      label: 'Password',
      keyboardType: 'default',
      autoCapitalize: 'none',
      secureTextEntry: true
    }
  ]

  const handleSubmitRow = async (row) => {
    const nextValue = localDraft[row.key]

    if (row.key === 'password' && !nextValue) {
      Toast.show({
        type: 'info',
        text1: 'Missing value',
        text2: 'Please input new password'
      })
      return
    }

    const isSuccess = await onSubmitUpdate({
      fieldKey: row.key,
      nextValue
    })
    if (isSuccess) {
      setLocalDraft((current) => ({
        ...current,
        [row.key]: row.key === 'password' ? '' : nextValue
      }))
    }
  }

  const handleDeleteRow = async (row) => {
    const isSuccess = await onSubmitUpdate({
      fieldKey: row.key,
      nextValue: ''
    })
    if (isSuccess) {
      setLocalDraft((current) => ({
        ...current,
        [row.key]: ''
      }))
    }
  }

  const formatFieldValue = (fieldKey, fieldValue) => {
    if (typeof fieldValue !== 'string') {
      return fieldValue
    }

    if (
      fieldKey === 'email' ||
      fieldKey === 'phone' ||
      fieldKey === 'gameAccountID' ||
      fieldKey === 'bio' ||
      fieldKey === 'password'
    ) {
      return fieldValue.trim()
    }

    return fieldValue
  }

  const handleBlurField = (fieldKey) => {
    const currentValue = localDraft[fieldKey]
    const formattedValue = formatFieldValue(fieldKey, currentValue)

    if (formattedValue === currentValue) {
      return
    }

    Toast.show({
      type: 'info',
      text1: 'Formatted value',
      text2: `${fieldKey} has been formatted.`
    })

    setLocalDraft((current) => ({
      ...current,
      [fieldKey]: formattedValue
    }))
  }

  return (
    <Modal
      visible={mounted}
      transparent
      animationType='none'
      onRequestClose={() => close(onClose)}
    >
      <View className='flex-1 justify-end'>
        <Pressable className='absolute inset-0' onPress={() => close(onClose)}>
          <Animated.View
            style={{
              flex: 1,
              backgroundColor: '#000000',
              opacity: backdropOpacity
            }}
          />
        </Pressable>

        <Animated.View
          className='bg-primary rounded-t-3xl px-4 pt-5 pb-8 max-h-[68%]'
          style={{ transform: [{ translateY }] }}
        >
          <View className='items-center mb-4'>
            <View className='w-10 h-1.5 rounded-full bg-black-200' />
          </View>
          {submittingField ? (
            <View className='mt-3 flex-row items-center bg-black-100 border border-black-200 rounded-xl px-3 py-2'>
              <ActivityIndicator size='small' color='#FFFFFF' />
              <Text className='text-gray-100 text-xs ml-2'>
                Saving {submittingField}...
              </Text>
            </View>
          ) : null}

          <KeyboardAwareScrollView
            className='mt-4'
            enableOnAndroid
            extraScrollHeight={16}
            keyboardOpeningTime={0}
            keyboardShouldPersistTaps='handled'
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {rows.map((row) => {
              const isSubmitting = submittingField === row.key
              const isBio = row.key === 'bio'
              const isPassword = row.key === 'password'
              const isDisabled = isSubmitting
              const isSexSelect = row.key === 'sex'

              return (
                <View
                  key={row.key}
                  className='bg-black-100 border border-black-200 rounded-2xl p-3 mt-3'
                >
                  <Text className='text-white font-psemibold text-sm'>
                    {row.label}
                  </Text>

                  {isSexSelect ? (
                    <View className='mt-3'>
                      {SEX_OPTIONS.map((option) => {
                        const isSelected = localDraft.sex === option.value
                        return (
                          <Pressable
                            key={option.value}
                            onPress={() =>
                              setLocalDraft((current) => ({
                                ...current,
                                sex: option.value
                              }))
                            }
                            className={`mt-2 rounded-xl border px-3 py-3 flex-row items-center justify-between ${isSelected ? 'border-secondary bg-black-200' : 'border-black-200 bg-black-200/70'}`}
                          >
                            <View className='flex-row items-center'>
                              <MaterialCommunityIcons
                                name={option.icon}
                                size={14}
                                color={option.color}
                              />
                              <Text
                                className='text-sm font-psemibold ml-2'
                                style={{ color: option.color }}
                              >
                                {option.value}
                              </Text>
                            </View>
                            {isSelected ? (
                              <View className='w-2 h-2 rounded-full bg-secondary' />
                            ) : null}
                          </Pressable>
                        )
                      })}
                    </View>
                  ) : (
                    <TextInput
                      value={localDraft[row.key]}
                      onChangeText={(value) =>
                        setLocalDraft((current) => ({
                          ...current,
                          [row.key]: value
                        }))
                      }
                      onBlur={() => handleBlurField(row.key)}
                      placeholder={
                        isPassword
                          ? 'Enter new password'
                          : `Enter ${row.label.toLowerCase()}`
                      }
                      placeholderTextColor='#7B7B8B'
                      secureTextEntry={row.secureTextEntry}
                      keyboardType={row.keyboardType}
                      autoCapitalize={row.autoCapitalize}
                      autoCorrect={false}
                      multiline={Boolean(row.multiline)}
                      numberOfLines={row.numberOfLines}
                      maxLength={row.maxLength}
                      textAlignVertical={isBio ? 'top' : 'center'}
                      className={`mt-3 border border-black-200 rounded-xl bg-black-200 text-white px-3 text-sm ${isBio ? 'py-2 min-h-[92px]' : 'py-3'}`}
                    />
                  )}

                  {isBio ? (
                    <Text className='text-[10px] text-gray-100 mt-1 text-right'>
                      {localDraft.bio.length}/256
                    </Text>
                  ) : null}

                  <View className='flex-row items-center mt-3'>
                    <Pressable
                      className={`w-1/4 rounded-xl items-center justify-center bg-secondary py-2 ${isDisabled ? 'opacity-60' : ''}`}
                      onPress={() => handleSubmitRow(row)}
                      disabled={isDisabled}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size='small' color='#FFFFFF' />
                      ) : (
                        <Text className='text-primary font-psemibold text-sm'>
                          Submit
                        </Text>
                      )}
                    </Pressable>

                    {isPassword ? null : (
                      <Pressable
                        className={`w-1/4 rounded-xl items-center justify-center py-2 ml-3 border border-red-500 ${isDisabled ? 'opacity-60' : ''}`}
                        onPress={() => handleDeleteRow(row)}
                        disabled={isDisabled}
                      >
                        <Text className='text-red-400 font-psemibold text-sm'>
                          Delete
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )
            })}
          </KeyboardAwareScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

export default ProfileEditModal
