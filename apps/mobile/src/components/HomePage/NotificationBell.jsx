import { TouchableOpacity, View } from "react-native";
import { Bell } from "lucide-react-native";

export function NotificationBell() {
  return (
    <TouchableOpacity
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(255, 255, 255, 0.1)",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2.5,
        borderColor: "rgba(255, 255, 255, 0.1)",
      }}
    >
      <Bell size={22} color="#FFFFFF" />
      <View
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          width: 8,
          height: 8,
          backgroundColor: "#F7D1D7",
          borderRadius: 4,
          borderWidth: 2.5,
          borderColor: "#491624",
        }}
      />
    </TouchableOpacity>
  );
}
