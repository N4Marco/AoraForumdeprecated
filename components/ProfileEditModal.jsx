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

const createDraftState = () => ({
  email: '',
  phone: '',
  dateOfBirth: '',
  sex: '',
  gameAccountID: '',
  bio: '',
  password: ''
})

const ProfileEditModal = ({
  visible,
  onClose,
  user,
  onSubmitField,
  submittingField
}) => {
  const [draft, setDraft] = useState(createDraftState())

  useEffect(() => {
    if (!visible) return
    setDraft(createDraftState())
  }, [visible, user?.$id])

  const rows = [
    {
      key: 'email',
      label: 'Email',
      currentValue: user?.email,
      keyboardType: 'email-address',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'phone',
      label: 'Phone',
      currentValue: user?.phone,
      keyboardType: 'phone-pad',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'dateOfBirth',
      label: 'Date of birth',
      currentValue: user?.dateOfBirth,
      keyboardType: 'default',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'sex',
      label: 'Sex',
      currentValue: user?.sex,
      keyboardType: 'default',
      autoCapitalize: 'characters',
      secureTextEntry: false
    },
    {
      key: 'gameAccountID',
      label: 'Game account ID',
      currentValue: user?.gameAccountID,
      keyboardType: 'default',
      autoCapitalize: 'none',
      secureTextEntry: false
    },
    {
      key: 'bio',
      label: 'Bio',
      currentValue: user?.bio,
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
      currentValue: '',
      keyboardType: 'default',
      autoCapitalize: 'none',
      secureTextEntry: true
    }
  ]

  const handleSubmitRow = async (row) => {
    const rawValue =
      row.key === 'bio' ? draft[row.key].slice(0, 256) : draft[row.key]
    const nextValue = rawValue.trim()
    if (!nextValue) {
      Toast.show({
        type: 'info',
        text1: 'Missing value',
        text2: `Please input new ${row.label.toLowerCase()}`
      })
      return
    }

    const isSuccess = await onSubmitField(row.key, nextValue)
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
            Update each field with the button on the right.
          </Text>

          <ScrollView
            className='mt-4'
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps='handled'
          >
            {rows.map((row) => {
              const isPassword = row.key === 'password'
              const isSubmitting = submittingField === row.key
              const isBio = row.key === 'bio'

              return (
                <View
                  key={row.key}
                  className='bg-black-100 border border-black-200 rounded-2xl p-3 mt-3'
                >
                  <Text className='text-white font-psemibold text-sm'>
                    {row.label}
                  </Text>
                  <View className='flex-row mt-3'>
                    <View className='flex-1 mr-3'>
                      {!isPassword ? (
                        <>
                          <Text className='text-[11px] text-gray-100 mb-1'>
                            Current
                          </Text>
                          <TextInput
                            editable={false}
                            value={row.currentValue ?? ''}
                            placeholder='-'
                            placeholderTextColor='#7B7B8B'
                            multiline={isBio}
                            numberOfLines={isBio ? 3 : undefined}
                            textAlignVertical={isBio ? 'top' : 'center'}
                            className={`border border-black-200 rounded-xl bg-black-200 text-gray-100 px-3 text-sm ${isBio ? 'py-2 min-h-[92px]' : 'py-3'}`}
                          />
                        </>
                      ) : null}

                      <Text
                        className={`text-[11px] text-gray-100 mb-1 ${isPassword ? '' : 'mt-3'}`}
                      >
                        New
                      </Text>
                      <TextInput
                        value={draft[row.key]}
                        onChangeText={(value) =>
                          setDraft((current) => ({
                            ...current,
                            [row.key]: isBio ? value.slice(0, 256) : value
                          }))
                        }
                        placeholder={`New ${row.label.toLowerCase()}`}
                        placeholderTextColor='#7B7B8B'
                        secureTextEntry={row.secureTextEntry}
                        keyboardType={row.keyboardType}
                        autoCapitalize={row.autoCapitalize}
                        autoCorrect={false}
                        multiline={Boolean(row.multiline)}
                        numberOfLines={row.numberOfLines}
                        maxLength={row.maxLength}
                        textAlignVertical={isBio ? 'top' : 'center'}
                        className={`border border-black-200 rounded-xl bg-black-200 text-white px-3 text-sm ${isBio ? 'py-2 min-h-[92px]' : 'py-3'}`}
                      />
                      {isBio ? (
                        <Text className='text-[10px] text-gray-100 mt-1 text-right'>
                          {draft.bio.length}/256
                        </Text>
                      ) : null}
                    </View>

                    <Pressable
                      className={`w-[92px] rounded-xl items-center justify-center bg-secondary ${isSubmitting ? 'opacity-60' : ''}`}
                      onPress={() => handleSubmitRow(row)}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size='small' color='#FFFFFF' />
                      ) : (
                        <Text className='text-primary font-psemibold text-sm'>
                          Submit
                        </Text>
                      )}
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
