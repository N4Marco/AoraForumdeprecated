import { useEffect, useMemo, useState } from 'react'
import { TextInput, View } from 'react-native'

const createSegmentStyle = (style = {}) => ({
  bold: Boolean(style.bold),
  italic: Boolean(style.italic),
  color: style.color
})

const createTextSegment = (text = '', style = {}) => ({
  text,
  ...createSegmentStyle(style)
})

const getSegmentsText = (segments = []) =>
  (Array.isArray(segments) && segments.length
    ? segments.map((segment) =>
        createTextSegment(segment?.text, createSegmentStyle(segment || {}))
      )
    : [createTextSegment('')]
  )
    .map((segment) => segment.text)
    .join('')

const RichTextBlockEditor = ({
  value = [],
  placeholder = 'Write...',
  onChange,
  onFocus
}) => {
  const [text, setText] = useState(() => getSegmentsText(value))

  const incomingText = useMemo(() => getSegmentsText(value), [value])

  useEffect(() => {
    if (incomingText === text) return
    setText(incomingText)
  }, [incomingText, text])

  const handleChange = (nextText) => {
    setText(nextText)
    onChange?.([
      {
        text: nextText,
        bold: false,
        italic: false,
        color: 'default'
      }
    ])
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
