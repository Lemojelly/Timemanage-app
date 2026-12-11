import { useEffect, useState } from 'react';
import { Animated, Pressable, type PressableProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function useButtonMotion() {
  const [motion] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  useEffect(() => () => motion.stopAnimation(), [motion]);

  return {
    pressIn() {
      if (reduced) return;
      Animated.timing(motion, { toValue: 1, duration: 65, useNativeDriver: true }).start();
    },
    pressOut() {
      if (reduced) return;
      Animated.timing(motion, { toValue: 0, duration: 85, useNativeDriver: true }).start();
    },
    style: {
      transform: [
        { translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) },
      ],
    },
  };
}

export function PixelPressable({ style, onPressIn, onPressOut, onHoverIn, onHoverOut, ...props }: PressableProps) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const motion = useButtonMotion();
  return (
    <AnimatedPressable {...props}
      style={[typeof style === 'function' ? style({ pressed, hovered }) : style,
        props.accessibilityRole !== undefined && pressableStyles.depth, pressed && pressableStyles.pressed, motion.style]}
      onPressIn={event => { setPressed(true); motion.pressIn(); onPressIn?.(event); }}
      onPressOut={event => { setPressed(false); motion.pressOut(); onPressOut?.(event); }}
      onHoverIn={event => { setHovered(true); onHoverIn?.(event); }}
      onHoverOut={event => { setHovered(false); onHoverOut?.(event); }}
    />
  );
}

const pressableStyles = {
  depth: { boxShadow: '3px 3px 0px #080507' },
  pressed: { boxShadow: '0px 0px 0px transparent' },
};
