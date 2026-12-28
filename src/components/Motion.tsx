import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

/**
 * Tactile spring button: scales down smoothly on press and springs back.
 */
interface SpringButtonProps {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  scaleTo?: number;
}

export const SpringButton: React.FC<SpringButtonProps> = ({
  onPress,
  style,
  containerStyle,
  children,
  scaleTo = 0.93,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  };

  const pressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 26,
      bounciness: 10,
    }).start();
  };

  return (
    <Pressable style={containerStyle} onPress={onPress} onPressIn={pressIn} onPressOut={pressOut}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/**
 * Smooth page-to-page fade + subtle upward glide transition.
 */
export const AnimatedScreen: React.FC<{ children: React.ReactNode; screenKey: string }> = ({
  children,
  screenKey,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(14);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        speed: 24,
        bounciness: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, [screenKey, opacity, translateY]);

  return (
    <Animated.View style={{ flex: 1, opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};

/**
 * Smooth entrance animation for chat bubbles and cards.
 */
export const AnimatedEntrance: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({
  children,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        speed: 22,
        bounciness: 5,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

/**
 * Live organic audio waveform animation (recording & playback).
 */
export const LiveWaveform: React.FC<{
  active: boolean;
  color: string;
  barCount?: number;
  maxHeight?: number;
  level?: number; // 0..1 real audio/beat energy
}> = ({ active, color, barCount = 22, maxHeight = 74, level }) => {
  const anims = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.12))
  ).current;

  useEffect(() => {
    const center = (barCount - 1) / 2;
    const animations = anims.map((val, i) => {
      if (!active) {
        return Animated.timing(val, {
          toValue: 0.1,
          duration: 240,
          useNativeDriver: true,
        });
      }
      const dist = 1 - Math.abs(i - center) / Math.max(1, center);
      const jitter = 0.72 + ((i * 17 + Math.round((level ?? 0.5) * 100)) % 5) * 0.08;
      const target = Math.max(
        0.1,
        Math.min(1, (level !== undefined ? level : 0.45) * (0.45 + 0.55 * dist) * jitter)
      );
      return Animated.timing(val, {
        toValue: target,
        duration: 95,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      });
    });

    Animated.parallel(animations).start();
  }, [active, level, anims, barCount]);

  return (
    <View style={[styles.waveWrap, { height: maxHeight }]}>
      {anims.map((val, i) => (
        <Animated.View
          key={i}
          style={[
            styles.waveBar,
            {
              height: maxHeight,
              backgroundColor: color,
              transform: [{ scaleY: val }],
            },
          ]}
        />
      ))}
    </View>
  );
};

/**
 * Expanding sonar pulse ring for active Record Orb or Play state.
 */
export const PulseRing: React.FC<{ active: boolean; color: string; size: number }> = ({
  active,
  color,
  size,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      scale.setValue(1);
      opacity.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.55,
            duration: 1100,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.6, duration: 150, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 950, useNativeDriver: true }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, scale, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2.5,
        borderColor: color,
        opacity,
        transform: [{ scale }],
      }}
    />
  );
};

const styles = StyleSheet.create({
  waveWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 4,
  },
  waveBar: {
    width: 5,
    borderRadius: 3,
  },
});
