import { Animated } from 'react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const formatRoleJoinedAt = (joinedAt) => {
  if (!joinedAt) return '-'

  const date = new Date(joinedAt)
  if (Number.isNaN(date.getTime())) return '-'

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()

  return `${day}/${month}/${year}`
}

const useRoleInfoAnimation = (role) => {
  const [roleInfoStep, setRoleInfoStep] = useState(0)
  const roleInfoOpacity = useRef(new Animated.Value(1)).current
  const roleInfoTranslateY = useRef(new Animated.Value(0)).current
  const isRoleInfoAnimatingRef = useRef(false)

  const roleInfoItems = useMemo(
    () => [
      { type: 'badge', value: role?.roleName || '-' },
      {
        type: 'text',
        value: role?.description || 'No role description'
      },
      {
        type: 'text',
        value: `Joined at ${formatRoleJoinedAt(role?.joinedAt)}`
      }
    ],
    [role?.description, role?.joinedAt, role?.roleName]
  )

  const currentRoleInfo = roleInfoItems[roleInfoStep] || roleInfoItems[0]

  const handleToggleRoleInfo = useCallback(() => {
    if (role?.roleName === 'CUSTOMER' || isRoleInfoAnimatingRef.current) {
      return
    }

    const nextRoleInfoStep = (roleInfoStep + 1) % roleInfoItems.length
    const isWrapAround = nextRoleInfoStep === 0
    const exitOffset = isWrapAround ? 10 : -10
    const entryOffset = isWrapAround ? -10 : 10

    isRoleInfoAnimatingRef.current = true
    Animated.parallel([
      Animated.timing(roleInfoOpacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true
      }),
      Animated.timing(roleInfoTranslateY, {
        toValue: exitOffset,
        duration: 120,
        useNativeDriver: true
      })
    ]).start(() => {
      roleInfoOpacity.setValue(0)
      roleInfoTranslateY.setValue(entryOffset)
      setRoleInfoStep(nextRoleInfoStep)

      requestAnimationFrame(() => {
        Animated.parallel([
          Animated.timing(roleInfoOpacity, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true
          }),
          Animated.timing(roleInfoTranslateY, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true
          })
        ]).start(() => {
          isRoleInfoAnimatingRef.current = false
        })
      })
    })
  }, [
    role?.roleName,
    roleInfoItems.length,
    roleInfoOpacity,
    roleInfoStep,
    roleInfoTranslateY
  ])

  useEffect(() => {
    setRoleInfoStep(0)
    roleInfoOpacity.setValue(1)
    roleInfoTranslateY.setValue(0)
    isRoleInfoAnimatingRef.current = false
  }, [
    role?.description,
    role?.joinedAt,
    role?.roleName,
    roleInfoOpacity,
    roleInfoTranslateY
  ])

  return {
    currentRoleInfo,
    roleInfoOpacity,
    roleInfoTranslateY,
    handleToggleRoleInfo,
    isRoleCustomer: role?.roleName === 'CUSTOMER'
  }
}

export default useRoleInfoAnimation
