import { View, Text } from "react-native";
import { Wand2 } from "lucide-react-native";

export function ChatMessage({ message }) {
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      {message.role === "assistant" && (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: "#F7D1D7",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 4,
          }}
        >
          <Wand2 size={18} color="#491624" fill="#491624" />
        </View>
      )}
      <View
        style={{
          flex: 1,
          backgroundColor:
            message.role === "assistant"
              ? "rgba(255,255,255,0.1)"
              : "rgba(247,209,215,0.2)",
          borderRadius: 16,
          borderTopLeftRadius: message.role === "assistant" ? 0 : 16,
          borderTopRightRadius: message.role === "user" ? 0 : 16,
          padding: 16,
          borderWidth: 2.5,
          borderColor: "rgba(255,255,255,0.05)",
          marginLeft: message.role === "user" ? 44 : 0,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            lineHeight: 20,
            color:
              message.role === "assistant"
                ? "rgba(255,234,239,0.9)"
                : "#FFFFFF",
          }}
        >
          {message.content}
        </Text>
      </View>
    </View>
  );
}
