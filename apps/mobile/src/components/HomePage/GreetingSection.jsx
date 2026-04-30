import { View, Text } from "react-native";

export function GreetingSection({ greeting, userName }) {
  return (
    <View>
      <Text
        style={{
          color: "rgba(255, 255, 255, 0.7)",
          fontSize: 16,
          fontWeight: "400",
          marginBottom: 4,
        }}
      >
        {greeting}
      </Text>
      <Text style={{ color: "#FFFFFF", fontSize: 28, fontWeight: "600" }}>
        {userName}
      </Text>
    </View>
  );
}
