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
  children: React.ReactNode;
  scaleTo?: number;
}

export const SpringButton: React.FC<SpringButtonProps> = ({
  onPress,
  style,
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
    <Pressable onPress={onPress} onPressIn={pressIn} onPressOut={pressOut}>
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
}> = ({ active, color, barCount = 22, maxHeight = 74 }) => {
  const anims = useRef(
    Array.from({ length: barCount }, (_, i) => new Animated.Value(0.2 + (i % 5) * 0.12))
  ).current;

  useEffect(() => {
    const loops = anims.map((val, i) => {
      if (!active) {
        return Animated.timing(val, {
          toValue: 0.18 + ((i * 7) % 5) * 0.08,
          duration: 400,
          useNativeDriver: true,
        });
      }
      const dur = 260 + (i % 6) * 75;
      const peak = 0.55 + ((i * 13) % 5) * 0.11;
      const low = 0.14 + (i % 3) * 0.08;
      return Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: peak,
            duration: dur,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: low,
            duration: dur + 60,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      );
    });

    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [active, anims]);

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
