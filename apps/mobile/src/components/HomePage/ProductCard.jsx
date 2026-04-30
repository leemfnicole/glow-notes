import { View, Text, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import { Heart, Target } from "lucide-react-native";

export function ProductCard({ product, index }) {
  return (
    <View
      style={{
        width: 220,
        backgroundColor: "#5D1C2E",
        borderRadius: 28,
        padding: 12,
        borderWidth: 2.5,
        borderColor:
          index === 0 ? "rgba(247,209,215,0.3)" : "rgba(255,255,255,0.05)",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      }}
    >
      {/* Heart Button */}
      <TouchableOpacity
        style={{
          position: "absolute",
          top: 20,
          right: 20,
          zIndex: 10,
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: "#ffffff",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
        }}
      >
        <Heart
          size={20}
          color="#491624"
          fill={index === 0 ? "#491624" : "transparent"}
        />
      </TouchableOpacity>

      {/* Product Image Placeholder */}
      <View
        style={{
          width: "100%",
          height: 220,
          borderRadius: 20,
          backgroundColor: "#ffffff",
          marginBottom: 16,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {product.image_url ? (
          <Image
            source={{ uri: product.image_url }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: 60,
              height: 120,
              backgroundColor: "#e0e0e0",
              borderRadius: 8,
            }}
          />
        )}

        {/* Match Badge */}
        <View
          style={{
            position: "absolute",
            bottom: 12,
            left: 12,
            backgroundColor: "rgba(73,22,36,0.9)",
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            borderWidth: 2.5,
            borderColor: "rgba(255,255,255,0.1)",
          }}
        >
          <Target size={12} color="#F7D1D7" fill="#F7D1D7" />
          <Text
            style={{
              fontSize: 10,
              fontWeight: "bold",
              color: "#ffffff",
            }}
          >
            {98 - index * 5}% Match
          </Text>
        </View>
      </View>

      {/* Product Info */}
      <View style={{ paddingHorizontal: 8, paddingBottom: 8 }}>
        <Text
          style={{
            fontSize: 10,
            textTransform: "uppercase",
            color: "rgba(247,209,215,0.8)",
            fontWeight: "500",
            letterSpacing: 1.5,
            marginBottom: 4,
          }}
        >
          {product.category || "Skincare"}
        </Text>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "600",
            color: "#ffffff",
            fontFamily: "Georgia",
            marginBottom: 4,
            lineHeight: 20,
          }}
        >
          {product.name}
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 12,
            lineHeight: 16,
          }}
          numberOfLines={2}
        >
          {product.review || "Recommended for your skin type"}
        </Text>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 12,
            borderTopWidth: 2.5,
            borderTopColor: "rgba(255,255,255,0.1)",
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "500",
              color: "#ffffff",
            }}
          >
            ${(Math.random() * 30 + 15).toFixed(2)}
          </Text>
          {index === 0 && (
            <Text
              style={{
                fontSize: 10,
                color: "#F7D1D7",
                backgroundColor: "rgba(247,209,215,0.1)",
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 999,
                fontWeight: "500",
              }}
            >
              In Stash
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}
