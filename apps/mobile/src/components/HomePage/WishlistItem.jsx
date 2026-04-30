import { View, Text, TouchableOpacity } from "react-native";
import { ShoppingBag, Target } from "lucide-react-native";

export function WishlistItem({ item }) {
  return (
    <View
      style={{
        backgroundColor: "#5D1C2E",
        borderRadius: 20,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderWidth: 2.5,
        borderColor: "rgba(255, 255, 255, 0.05)",
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 16,
          backgroundColor: "#FFFFFF",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ShoppingBag size={28} color="#491624" />
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 10,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            color: "rgba(247, 209, 215, 0.8)",
            fontWeight: "500",
            marginBottom: 2,
          }}
        >
          {item.category}
        </Text>
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 14,
            fontWeight: "600",
            marginBottom: 4,
          }}
        >
          {item.name}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 14,
              fontWeight: "600",
            }}
          >
            {item.price}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Target size={12} color="#F7D1D7" fill="#F7D1D7" />
            <Text
              style={{
                color: "#F7D1D7",
                fontSize: 11,
                fontWeight: "600",
              }}
            >
              {item.match}%
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: "#F7D1D7",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.15,
          shadowRadius: 4,
        }}
      >
        <ShoppingBag size={18} color="#491624" />
      </TouchableOpacity>
    </View>
  );
}
