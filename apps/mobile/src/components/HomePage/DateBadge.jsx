import { View, Text } from "react-native";

export function DateBadge({ dayOfMonth, month }) {
  return (
    <View
      style={{
        width: 80,
        height: 80,
        borderRadius: 20,
        borderWidth: 2.5,
        borderColor: "rgba(255, 255, 255, 0.3)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize: 32, fontWeight: "600" }}>
        {dayOfMonth}
      </Text>
      <Text
        style={{
          color: "#FFFFFF",
          fontSize: 14,
          fontWeight: "500",
          letterSpacing: 1,
        }}
      >
        {month}
      </Text>
    </View>
  );
}
