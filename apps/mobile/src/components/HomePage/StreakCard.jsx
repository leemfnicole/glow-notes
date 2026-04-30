import { View, Text } from "react-native";
import { Flame } from "lucide-react-native";

export function StreakCard({ streakDays, weekDays, currentDayIndex }) {
  return (
    <View
      style={{
        backgroundColor: "#5D1C2E",
        borderRadius: 32,
        padding: 20,
        borderWidth: 2.5,
        borderColor: "rgba(255,255,255,0.05)",
        marginBottom: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      }}
    >
      {/* Streak Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: "rgba(247, 209, 215, 0.2)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Flame size={20} color="#F7D1D7" fill="#F7D1D7" />
          </View>
          <Text style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "600" }}>
            {streakDays} Day Streak
          </Text>
        </View>
      </View>

      {/* Weekly Progress */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 4,
        }}
      >
        {weekDays.map((day, index) => {
          const isCompleted = index < currentDayIndex;
          const isCurrent = index === currentDayIndex;
          const isFuture = index > currentDayIndex;

          return (
            <View key={index} style={{ alignItems: "center", gap: 8, flex: 1 }}>
              <Text
                style={{
                  fontSize: 10,
                  color: isFuture ? "rgba(255, 255, 255, 0.3)" : "#FFFFFF",
                  fontWeight: "500",
                }}
              >
                {day}
              </Text>
              {isCurrent ? (
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    borderWidth: 2.5,
                    borderColor: "#F7D1D7",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#5D1C2E",
                  }}
                >
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: "#F7D1D7",
                    }}
                  />
                </View>
              ) : (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: isFuture
                      ? "rgba(255, 255, 255, 0.2)"
                      : "#F7D1D7",
                    shadowColor: isCompleted ? "#F7D1D7" : "transparent",
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.4,
                    shadowRadius: 8,
                  }}
                />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
