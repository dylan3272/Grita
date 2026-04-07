import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

export default function App() {
  const [isScreaming, setIsScreaming] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [frutos, setFrutos] = useState(0);
  const MAX_FRUTOS = 3;

  const recordingRef = useRef(null);
  const chargeLevel = useRef(new Animated.Value(0)).current;

  const umbralVolumen = -25;

  const mensajesGritando = [
    "LA CONSTANCIA CONSTRUYE EL CAMINO. MANTÉN EL PULSO.",
    "EL ESFUERZO SOSTENIDO FORJA EL CARÁCTER. NO TE RINDAS.",
    "LA VERDADERA PRUEBA ES LA RESISTENCIA. YA CASI LLEGAS.",
  ];

  const mensajesFuga = [
    "LA DUDA CONSUME LO QUE LA DISCIPLINA CREÓ.",
    "EL PROGRESO SE DESVANECE SIN PERSISTENCIA.",
    "ABANDONAR AHORA ES PERDERLO TODO. RETOMA EL CONTROL.",
  ];

  useEffect(() => {
    setupAudio();
    return () => {
      if (recordingRef.current) recordingRef.current.stopAndUnloadAsync();
    };
  }, []);

  const setupAudio = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status === "granted") {
        setHasPermission(true);
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        const { recording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.LOW_QUALITY,
          (status) => {
            if (status.isRecording && status.metering !== undefined) {
              setIsScreaming(status.metering > umbralVolumen);
            }
          },
          150,
        );
        recordingRef.current = recording;
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    let hapticsInterval = null;
    if (isScreaming && frutos < MAX_FRUTOS) {
      hapticsInterval = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, 150);
    }
    return () => {
      if (hapticsInterval) clearInterval(hapticsInterval);
    };
  }, [isScreaming, frutos]);

  useEffect(() => {
    if (frutos >= MAX_FRUTOS) return;

    const tiemposDeCarga = [4000, 8000, 12000];
    const tiemposDeFuga = [1500, 1000, 700];

    const currentChargeDuration = tiemposDeCarga[frutos];
    const currentDrainDuration = tiemposDeFuga[frutos];

    const chargeAnimation = Animated.timing(chargeLevel, {
      toValue: 1,
      duration: currentChargeDuration,
      useNativeDriver: false,
    });

    const drainAnimation = Animated.timing(chargeLevel, {
      toValue: 0,
      duration: currentDrainDuration,
      useNativeDriver: false,
    });

    if (isScreaming) {
      drainAnimation.stop();
      chargeAnimation.start();
    } else {
      chargeAnimation.stop();
      drainAnimation.start();
    }

    const listenerId = chargeLevel.addListener(({ value }) => {
      if (value >= 0.99 && frutos < MAX_FRUTOS) {
        setFrutos((prev) => prev + 1);
        chargeAnimation.stop();
        chargeLevel.setValue(0);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    });

    return () => {
      chargeAnimation.stop();
      drainAnimation.stop();
      chargeLevel.removeListener(listenerId);
    };
  }, [isScreaming, frutos]);

  const batteryWidth = chargeLevel.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const batteryColor = chargeLevel.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ["#ff3333", "#ffaa00", "#33ff33"],
  });

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>ESPERANDO MICRÓFONO...</Text>
      </View>
    );
  }

  const isFinished = frutos >= MAX_FRUTOS;

  return (
    <View style={styles.container}>
      <View style={styles.contentContainer}>
        {!isFinished && (
          <View style={styles.batteryWrapper}>
            <View style={styles.batteryBody}>
              <View style={styles.batteryCapBack} />
              <Animated.View
                style={[
                  styles.batteryProgress,
                  { width: batteryWidth, backgroundColor: batteryColor },
                ]}
              />
            </View>
            <View style={styles.batteryTip} />
          </View>
        )}

        <View style={styles.fruitsContainer}>
          {[1, 2, 3].map((item, index) => (
            <View
              key={index}
              style={[
                styles.fruitDot,
                frutos >= item ? styles.fruitActive : styles.fruitInactive,
              ]}
            />
          ))}
        </View>

        <View style={styles.terminal}>
          {isFinished ? (
            <Text
              style={[styles.terminalText, { color: "#33ff33", fontSize: 18 }]}
            >
              LA CONSTANCIA ROMPIÓ EL LÍMITE.{"\n"}AHORA ERES IMPARABLE.
            </Text>
          ) : (
            <Text
              style={[
                styles.terminalText,
                { color: isScreaming ? "#ffaa00" : "#ff3333" },
              ]}
            >
              {isScreaming ? mensajesGritando[frutos] : mensajesFuga[frutos]}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#050505",
    justifyContent: "center",
    alignItems: "center",
  },
  contentContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  batteryWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 40,
  },
  batteryBody: {
    width: 220,
    height: 90,
    borderWidth: 4,
    borderColor: "#444",
    borderRadius: 12,
    padding: 3,
    position: "relative",
    backgroundColor: "#111",
  },
  batteryProgress: {
    height: "100%",
    borderRadius: 6,
  },
  batteryCapBack: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#1a1a1a",
    borderRadius: 6,
  },
  batteryTip: {
    width: 15,
    height: 30,
    backgroundColor: "#444",
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  fruitsContainer: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 40,
  },
  fruitDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  fruitInactive: {
    borderColor: "#333",
    backgroundColor: "transparent",
  },
  fruitActive: {
    borderColor: "#33ff33",
    backgroundColor: "#33ff33",
    shadowColor: "#33ff33",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 5,
  },
  terminal: {
    paddingHorizontal: 20,
    height: 80,
    justifyContent: "center",
  },
  terminalText: {
    fontSize: 14,
    fontWeight: "bold",
    fontFamily: "monospace",
    letterSpacing: 1,
    textAlign: "center",
    lineHeight: 24,
  },
  statusText: {
    color: "#ff3333",
    fontSize: 16,
    fontFamily: "monospace",
    textAlign: "center",
  },
});
