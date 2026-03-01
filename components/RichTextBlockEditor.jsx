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

const areSegmentStylesEqual = (left = {}, right = {}) =>
  Boolean(left.bold) === Boolean(right.bold) &&
  Boolean(left.italic) === Boolean(right.italic) &&
  left.color === right.color

const normalizeSegments = (segments = []) => {
  const compacted = segments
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

const getSegmentsText = (segments = []) =>
  normalizeSegments(segments)
    .map((segment) => segment.text)
    .join('')

const RichTextBlockEditor = ({
  value = [],
  placeholder = 'Write...',
  type = 'paragraph',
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
          fontStyle: type === 'quote' ? 'italic' : 'normal',
          fontFamily: type === 'code' ? 'monospace' : undefined,
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom: 10,
          minHeight: 120
        }}
      />
    </View>
  )
}

export default RichTextBlockEditor
