import { View, Text, TouchableOpacity } from "react-native";

export function FriendActivityItem({ friend }) {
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
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: "rgba(247, 209, 215, 0.2)",
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 2.5,
          borderColor: "rgba(247, 209, 215, 0.3)",
        }}
      >
        <Text style={{ fontSize: 24 }}>{friend.avatar}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 14,
            fontWeight: "600",
            marginBottom: 2,
          }}
        >
          {friend.name}{" "}
          {friend.action === "added"
            ? "added"
            : friend.action === "completed"
              ? "completed"
              : "reviewed"}{" "}
          {friend.item}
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
              color: "rgba(255, 255, 255, 0.5)",
              fontSize: 12,
            }}
          >
            {friend.time}
          </Text>
          {friend.rating && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 2,
              }}
            >
              {[...Array(friend.rating)].map((_, i) => (
                <Text key={i} style={{ color: "#F7D1D7", fontSize: 10 }}>
                  ★
                </Text>
              ))}
            </View>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={{
          backgroundColor: "rgba(247, 209, 215, 0.1)",
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 12,
          borderWidth: 2.5,
          borderColor: "rgba(247, 209, 215, 0.2)",
        }}
      >
        <Text
          style={{
            color: "#F7D1D7",
            fontSize: 12,
            fontWeight: "500",
          }}
        >
          View
        </Text>
      </TouchableOpacity>
    </View>
  );
}
