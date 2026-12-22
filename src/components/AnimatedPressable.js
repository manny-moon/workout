import { useRef } from 'react';
import { Animated, Pressable } from 'react-native';

const AnimatedNativePressable = Animated.createAnimatedComponent(Pressable);

export default function AnimatedPressable({
  children,
  style,
  pressScale = 0.96,
  onPressIn,
  onPressOut,
  ...props
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = (event) => {
    Animated.spring(scale, {
      toValue: pressScale,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();

    if (onPressIn) {
      onPressIn(event);
    }
  };

  const handlePressOut = (event) => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();

    if (onPressOut) {
      onPressOut(event);
    }
  };

  return (
    <AnimatedNativePressable
      {...props}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedNativePressable>
  );
}
