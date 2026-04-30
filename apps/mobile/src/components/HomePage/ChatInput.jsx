import { View, TextInput, TouchableOpacity } from "react-native";
import { ArrowUp } from "lucide-react-native";

export function ChatInput({ value, onChangeText, onSubmit, disabled }) {
  return (
    <View style={{ position: "relative" }}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder="Ask about your routine..."
        placeholderTextColor="rgba(255,255,255,0.4)"
        editable={!disabled}
        multiline
        style={{
          backgroundColor: "rgba(0,0,0,0.2)",
          borderWidth: 2.5,
          borderColor: "rgba(255,255,255,0.1)",
          borderRadius: 24,
          paddingVertical: 14,
          paddingLeft: 20,
          paddingRight: 48,
          fontSize: 14,
          color: "#ffffff",
          maxHeight: 100,
        }}
      />
      <TouchableOpacity
        onPress={onSubmit}
        disabled={!value.trim() || disabled}
        style={{
          position: "absolute",
          right: 8,
          bottom: 8,
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor:
            !value.trim() || disabled ? "rgba(247,209,215,0.3)" : "#F7D1D7",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 4,
        }}
      >
        <ArrowUp size={18} color="#491624" strokeWidth={3} />
      </TouchableOpacity>
    </View>
  );
}
