import { View, Text, TouchableOpacity } from "react-native";
import { ChevronRight } from "lucide-react-native";

export function SectionHeader({ icon: Icon, title, onSeeAll }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {Icon && <Icon size={20} color="#F7D1D7" />}
        <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "600" }}>
          {title}
        </Text>
      </View>
      {onSeeAll && (
        <TouchableOpacity
          onPress={onSeeAll}
          style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
        >
          <Text
            style={{
              color: "rgba(247, 209, 215, 0.8)",
              fontSize: 12,
              fontWeight: "500",
            }}
          >
            See All
          </Text>
          <ChevronRight
            size={16}
            color="rgba(247, 209, 215, 0.8)"
            strokeWidth={2.5}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}
