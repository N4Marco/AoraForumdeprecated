import { useEffect, useState } from 'react'
import { TextInput, View } from 'react-native'

const RichTextBlockEditor = ({
  value = '',
  placeholder = 'Write...',
  onChange,
  onFocus
}) => {
  const [text, setText] = useState(() => (typeof value === 'string' ? value : ''))

  useEffect(() => {
    const incoming = typeof value === 'string' ? value : ''
    if (incoming === text) return
    setText(incoming)
  }, [value, text])

  const handleChange = (nextText) => {
    setText(nextText)
    onChange?.(nextText)
  }

  return (
    <View>
      <TextInput
        value={text}
        placeholder={placeholder}
        placeholderTextColor='#7B7B8B'
        multiline
        scrollEnabled={false}
        textAlignVertical='top'
        onFocus={onFocus}
        onChangeText={handleChange}
        style={{
          color: '#FFFFFF',
          lineHeight: 20,
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom: 10
        }}
      />
    </View>
  )
}

export default RichTextBlockEditor
