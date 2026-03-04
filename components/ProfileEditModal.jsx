import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View
} from 'react-native'
import { useEffect, useState } from 'react'
import Toast from 'react-native-toast-message'

const createDraftState = (user = {}) => ({
  email: user?.email ?? '',
  phone: user?.phone ?? '',
  dateOfBirth: user?.dateOfBirth ?? '',
  sex: user?.sex ?? '',
  gameAccountID: user?.gameAccountID ?? '',
  bio: typeof user?.bio === 'string' ? user.bio.slice(0, 256) : '',
  password: ''
})

const ProfileEditModal = ({
  visible,
  onClose,
  user,
  onSubmitField,
  submittingField,
  isOffline = false
}) => {
  const [draft, setDraft] = useState(createDraftState(user))

  useEffect(() => {
    if (!visible) return
    setDraft(createDraftState(user))
  }, [visible, user?.$id, user])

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
      keyboardType: 'default',
      autoCapitalize: 'characters',
      secureTextEntry: false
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
    const rawValue =
      row.key === 'bio' ? draft[row.key].slice(0, 256) : draft[row.key]
    const nextValue = row.key === 'password' ? rawValue.trim() : rawValue

    if (isOffline) {
      Toast.show({
        type: 'info',
        text1: 'Offline',
        text2: 'Reconnect internet before submitting changes'
      })
      return
    }

    if (row.key === 'password' && !nextValue) {
      Toast.show({
        type: 'info',
        text1: 'Missing value',
        text2: 'Please input new password'
      })
      return
    }

    const isSuccess = await onSubmitField(row.key, nextValue)
    if (isSuccess) {
      setDraft((current) => ({
        ...current,
        [row.key]: row.key === 'password' ? '' : nextValue
      }))
    }
  }

  const handleDeleteRow = async (row) => {
    if (isOffline) {
      Toast.show({
        type: 'info',
        text1: 'Offline',
        text2: 'Reconnect internet before deleting this value'
      })
      return
    }

    const isSuccess = await onSubmitField(row.key, '')
    if (isSuccess) {
      setDraft((current) => ({
        ...current,
        [row.key]: ''
      }))
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType='fade'
      onRequestClose={onClose}
    >
      <Pressable className='flex-1 bg-black/70 justify-end' onPress={onClose}>
        <Pressable
          className='bg-primary rounded-t-3xl px-4 pt-5 pb-8 max-h-[88%]'
          onPress={() => {}}
        >
          <View className='items-center mb-4'>
            <View className='w-10 h-1.5 rounded-full bg-black-200' />
          </View>
          <Text className='text-white font-psemibold text-lg'>
            Edit profile
          </Text>
          <Text className='text-gray-100 text-sm mt-2'>
            Edit value, then submit or delete.
          </Text>

          {isOffline ? (
            <View className='mt-3 bg-red-500/10 border border-red-500 rounded-xl px-3 py-2'>
              <Text className='text-red-200 text-xs font-psemibold'>
                Offline mode: submit/delete is temporarily disabled.
              </Text>
            </View>
          ) : null}

          {submittingField ? (
            <View className='mt-3 flex-row items-center bg-black-100 border border-black-200 rounded-xl px-3 py-2'>
              <ActivityIndicator size='small' color='#FFFFFF' />
              <Text className='text-gray-100 text-xs ml-2'>
                Saving {submittingField}...
              </Text>
            </View>
          ) : null}

          <ScrollView
            className='mt-4'
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps='handled'
          >
            {rows.map((row) => {
              const isSubmitting = submittingField === row.key
              const isBio = row.key === 'bio'
              const isPassword = row.key === 'password'
              const isDisabled = isSubmitting || isOffline

              return (
                <View
                  key={row.key}
                  className='bg-black-100 border border-black-200 rounded-2xl p-3 mt-3'
                >
                  <Text className='text-white font-psemibold text-sm'>
                    {row.label}
                  </Text>

                  <TextInput
                    value={draft[row.key]}
                    onChangeText={(value) =>
                      setDraft((current) => ({
                        ...current,
                        [row.key]: isBio ? value.slice(0, 256) : value
                      }))
                    }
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

                  {isBio ? (
                    <Text className='text-[10px] text-gray-100 mt-1 text-right'>
                      {draft.bio.length}/256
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

                    <Pressable
                      className={`w-1/4 rounded-xl items-center justify-center py-2 ml-3 border border-red-500 ${isDisabled ? 'opacity-60' : ''}`}
                      onPress={() => handleDeleteRow(row)}
                      disabled={isDisabled}
                    >
                      <Text className='text-red-400 font-psemibold text-sm'>
                        Delete
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

export default ProfileEditModal
