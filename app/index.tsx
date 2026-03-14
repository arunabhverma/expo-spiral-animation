import { BlurView } from "expo-blur";
import React, { useMemo } from "react";
import { Dimensions, Image, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDecay,
} from "react-native-reanimated";

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;

const POLAROID_RATIO = 6 / 5;

const items = 100;
const sizeX = 100;
const sizeY = sizeX * POLAROID_RATIO;

const angleStep = 0.8;
const growth = 40;

const centerX = SCREEN_WIDTH / 2;
const centerY = SCREEN_HEIGHT / 2;

const getImageUri = (index: number) =>
  `https://picsum.photos/seed/${index}/${sizeX}/${sizeX}`;

export default function Home() {
  const offset = useSharedValue(0);

  const basePoints = useMemo(() => {
    const arr = [];

    for (let i = 0; i < items; i++) {
      const angle = i * angleStep;
      arr.push(angle);
    }

    return arr;
  }, []);

  const panGesture = Gesture.Pan()
    .onChange((event) => {
      offset.value += event.changeY * 0.01;
    })
    .onEnd((e) => {
      offset.value = withDecay({
        velocity: e.velocityY * 0.01,
        deceleration: 0.998,
      });
    });

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.container}>
        {basePoints.map((_, index: number) => (
          <SpiralPoint key={index} index={index} offset={offset} />
        ))}
      </View>
    </GestureDetector>
  );
}

const SpiralPoint = ({
  index,
  offset,
}: {
  index: number;
  offset: SharedValue<number>;
}) => {
  const derived = useDerivedValue(() => {
    const t = index + offset.value;

    const a = t * angleStep;
    const radius = growth * a;

    if (radius < 10) {
      return { x: 0, y: 0, scale: 0.3, opacity: 0 };
    }

    const x = centerX + radius * Math.cos(a) - sizeX / 2;
    const y = centerY + radius * Math.sin(a) - sizeY / 2;

    const dx = x + sizeX / 2 - centerX;
    const dy = y + sizeY / 2 - centerY;

    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxDistance = 300;

    const progress = Math.min(distance / maxDistance, 1);
    const opacityProgress = Math.min((distance / maxDistance) * 3, 1);

    return {
      x,
      y,
      scale: 0.3 + progress * 0.7,
      opacity: opacityProgress,
    };
  });

  const animatedStyle = useAnimatedStyle(() => {
    const { x, y, scale, opacity } = derived.value;
    if (opacity === 0) return { opacity: 0 };
    return {
      transform: [{ translateX: x }, { translateY: y }, { scale }],
      opacity,
    };
  });

  const animatedProps = useAnimatedProps(() => {
    return {
      intensity: (1 - derived.value.opacity) * 40,
    };
  });

  return (
    <Animated.View style={[styles.items, animatedStyle]}>
      <AnimatedBlurView
        animatedProps={animatedProps}
        style={[
          StyleSheet.absoluteFillObject,
          {
            zIndex: index * 10,
            left: -50,
            right: -50,
            top: -50,
            bottom: -50,
          },
        ]}
      />
      <Image
        source={{ uri: getImageUri(index) }}
        style={styles.image}
        resizeMode="cover"
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  items: {
    width: sizeX,
    height: sizeY,
    position: "absolute",
    alignItems: "center",
    backgroundColor: "white",
    padding: 5,
    boxShadow: "0 0 10px 0 rgba(0, 0, 0, 0.1)",
  },
  image: {
    width: "100%",
    aspectRatio: 1,
  },
});
