import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  Sun,
  Moon,
  Plus,
  X,
  Share2,
  Check,
  Sparkles,
  Droplets,
} from "lucide-react-native";
import { useState, useEffect, useCallback } from "react";
import useUser from "@/utils/useUser";
import { useRequireAuth } from "@/utils/auth/useAuth";

export default function RoutinesPage() {
  useRequireAuth();
  const insets = useSafeAreaInsets();
  const { data: user } = useUser();
  const [selectedType, setSelectedType] = useState("morning");
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [stepName, setStepName] = useState("");
  const [stepTag, setStepTag] = useState("");
  const [completionMap, setCompletionMap] = useState({});
  const [todayDate] = useState(new Date().toISOString().split("T")[0]);

  // Get current date/time for header
  const now = new Date();
  const day = now.getDate();
  const month = now
    .toLocaleDateString("en-US", { month: "short" })
    .toUpperCase();
  const time = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const fetchRoutines = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await fetch(`/api/routines?type=${selectedType}`);
      if (response.ok) {
        const data = await response.json();
        setRoutines(data.routines || []);
      }
    } catch (error) {
      console.error("Error fetching routines:", error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, selectedType]);

  const fetchCompletionStatus = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await fetch(
        `/api/routine-logs?type=${selectedType}&date=${todayDate}`,
      );
      if (response.ok) {
        const data = await response.json();
        setCompletionMap(data.completionMap || {});
      }
    } catch (error) {
      console.error("Error fetching completion status:", error);
    }
  }, [user?.id, selectedType, todayDate]);

  useEffect(() => {
    fetchRoutines();
    fetchCompletionStatus();
  }, [fetchRoutines, fetchCompletionStatus]);

  const toggleStepCompletion = async (routineId, currentStatus) => {
    const newStatus = !currentStatus;

    // Optimistic update
    setCompletionMap((prev) => ({
      ...prev,
      [routineId]: newStatus,
    }));

    try {
      const response = await fetch("/api/routine-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routineId,
          completed: newStatus,
          date: todayDate,
        }),
      });

      if (!response.ok) {
        setCompletionMap((prev) => ({
          ...prev,
          [routineId]: currentStatus,
        }));
      }
    } catch (error) {
      console.error("Error toggling completion:", error);
      setCompletionMap((prev) => ({
        ...prev,
        [routineId]: currentStatus,
      }));
    }
  };

  const calculateProgress = () => {
    if (routines.length === 0) return 0;
    const completed = routines.filter((r) => completionMap[r.id]).length;
    return Math.round((completed / routines.length) * 100);
  };

  const addStep = async () => {
    if (!stepName.trim()) return;

    try {
      const response = await fetch("/api/routines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routine_type: selectedType,
          routine_order: routines.length,
          step_name: stepName.trim(),
          step_tag: stepTag.trim().toUpperCase() || "APPLY",
        }),
      });

      if (response.ok) {
        setStepName("");
        setStepTag("");
        setShowAddModal(false);
        fetchRoutines();
      }
    } catch (error) {
      console.error("Error adding step:", error);
    }
  };

  const deleteStep = async (id) => {
    try {
      const response = await fetch(`/api/routines?id=${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchRoutines();
      }
    } catch (error) {
      console.error("Error deleting step:", error);
    }
  };

  const shareRoutine = async () => {
    if (routines.length === 0) {
      alert("Add some steps to your routine before sharing!");
      return;
    }

    try {
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareType: "routine",
          itemId: routines[0].id,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert(
          `${selectedType === "morning" ? "Morning" : "Night"} routine shared with your friends!`,
        );
      } else {
        alert(data.error || "Failed to share routine");
      }
    } catch (error) {
      console.error("Error sharing routine:", error);
      alert("Failed to share routine");
    }
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#4a0e1c",
        }}
      >
        <ActivityIndicator size="large" color="#fce4ec" />
      </View>
    );
  }

  const progress = calculateProgress();
  const completedCount = routines.filter((r) => completionMap[r.id]).length;
  const isComplete = routines.length > 0 && completedCount === routines.length;

  return (
    <View style={{ flex: 1, backgroundColor: "#4a0e1c" }}>
      <StatusBar style="light" />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 24,
          }}
        >
          {/* Date Badge */}
          <View
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 16,
              padding: 8,
              paddingHorizontal: 12,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: 24,
                fontWeight: "500",
                color: "#fce4ec",
                lineHeight: 28,
              }}
            >
              {day}
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "500",
                color: "#fce4ec",
                lineHeight: 20,
              }}
            >
              {month}
            </Text>
          </View>

          {/* Barcode + Time */}
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            <View
              style={{
                flexDirection: "row",
                height: 20,
                alignItems: "stretch",
                gap: 2,
              }}
            >
              <View style={{ width: 3, backgroundColor: "#fce4ec" }} />
              <View style={{ width: 1.5, backgroundColor: "#fce4ec" }} />
              <View style={{ width: 1.5, backgroundColor: "#fce4ec" }} />
              <View style={{ width: 3, backgroundColor: "#fce4ec" }} />
            </View>
            <Text
              style={{
                fontSize: 14,
                color: "#fce4ec",
                fontFamily: "Georgia",
                letterSpacing: 0.5,
              }}
            >
              {time}
            </Text>
          </View>
        </View>

        {/* Type Selector */}
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
          <TouchableOpacity
            onPress={() => setSelectedType("morning")}
            style={{
              flex: 1,
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 999,
              paddingVertical: 12,
              backgroundColor:
                selectedType === "morning" ? "#fce4ec" : "transparent",
            }}
          >
            <Text
              style={{
                textAlign: "center",
                fontSize: 16,
                fontWeight: "600",
                color: selectedType === "morning" ? "#4a0e1c" : "#fce4ec",
              }}
            >
              Morning
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSelectedType("night")}
            style={{
              flex: 1,
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 999,
              paddingVertical: 12,
              backgroundColor:
                selectedType === "night" ? "#fce4ec" : "transparent",
            }}
          >
            <Text
              style={{
                textAlign: "center",
                fontSize: 16,
                fontWeight: "600",
                color: selectedType === "night" ? "#4a0e1c" : "#fce4ec",
              }}
            >
              Night
            </Text>
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={{ marginBottom: 32 }}>
          <Text
            style={{
              fontSize: 40,
              fontWeight: "500",
              color: "#fce4ec",
              letterSpacing: -1,
              lineHeight: 44,
            }}
          >
            {selectedType === "morning" ? "Morning Routine" : "Night Routine"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginTop: 8,
            }}
          >
            <Sparkles size={16} color="#fce4ec" strokeWidth={2.5} />
            <Text
              style={{
                fontSize: 16,
                color: "#fce4ec",
                fontFamily: "Georgia",
                opacity: 0.8,
              }}
            >
              ({completedCount}/{routines.length} complete)
            </Text>
          </View>
        </View>

        {/* Timeline */}
        {routines.length > 0 ? (
          <View style={{ position: "relative", paddingLeft: 12 }}>
            {/* Spine */}
            <View
              style={{
                position: "absolute",
                left: 24,
                top: 0,
                bottom: 0,
                width: 2.5,
                backgroundColor: "#fce4ec",
                opacity: 0.3,
              }}
            />

            {/* Routine Items */}
            <View style={{ gap: 16 }}>
              {routines.map((routine, index) => {
                const isChecked = completionMap[routine.id] || false;
                const displayName = routine.step_name || routine.product_name;
                const displayTag = routine.step_tag || "APPLY";

                return (
                  <View
                    key={routine.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 16,
                    }}
                  >
                    {/* Step Node */}
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2.5,
                        borderColor: "#fce4ec",
                        backgroundColor: "#4a0e1c",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 2,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "bold",
                          color: "#fce4ec",
                          opacity: isChecked ? 0.3 : 1,
                        }}
                      >
                        {index + 1}
                      </Text>
                    </View>

                    {/* Card */}
                    <View
                      style={{
                        flex: 1,
                        borderWidth: 2.5,
                        borderColor: isChecked ? "#ffd700" : "#fce4ec",
                        borderRadius: 999,
                        paddingVertical: 10,
                        paddingHorizontal: 16,
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        backgroundColor: isChecked
                          ? "rgba(255, 215, 0, 0.05)"
                          : "rgba(252, 228, 236, 0.05)",
                      }}
                    >
                      <TouchableOpacity
                        onPress={() =>
                          toggleStepCompletion(routine.id, isChecked)
                        }
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                          flex: 1,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "500",
                            color: "#fce4ec",
                            textDecorationLine: isChecked
                              ? "line-through"
                              : "none",
                            opacity: isChecked ? 0.5 : 1,
                          }}
                        >
                          {displayName}
                        </Text>
                        <View
                          style={{
                            borderWidth: 1.5,
                            borderColor: "#fce4ec",
                            borderRadius: 999,
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              color: "#fce4ec",
                              textTransform: "uppercase",
                              opacity: 0.8,
                              letterSpacing: 1,
                            }}
                          >
                            {displayTag}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        {/* Checkbox */}
                        <TouchableOpacity
                          onPress={() =>
                            toggleStepCompletion(routine.id, isChecked)
                          }
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            borderWidth: 1.5,
                            borderColor: isChecked ? "#ffd700" : "#fce4ec",
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: isChecked
                              ? "#ffd700"
                              : "transparent",
                          }}
                        >
                          {isChecked && (
                            <Check size={12} color="#4a0e1c" strokeWidth={4} />
                          )}
                        </TouchableOpacity>

                        {/* Delete Button */}
                        <TouchableOpacity
                          onPress={() => deleteStep(routine.id)}
                          style={{ padding: 4 }}
                        >
                          <X
                            size={16}
                            color="#fce4ec"
                            strokeWidth={2}
                            opacity={0.6}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <View
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 24,
              padding: 32,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: 16,
                color: "#fce4ec",
                opacity: 0.6,
                textAlign: "center",
              }}
            >
              No routine steps yet.{"\n"}Add steps to build your routine.
            </Text>
          </View>
        )}

        {/* Status Banner */}
        {routines.length > 0 && (
          <View
            style={{
              marginTop: 32,
              borderWidth: 2.5,
              borderColor: isComplete ? "#ffd700" : "#fce4ec",
              borderRadius: 24,
              padding: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: isComplete
                ? "rgba(255, 215, 0, 0.1)"
                : "transparent",
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 10,
                  color: "#fce4ec",
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  marginBottom: 4,
                  opacity: 0.8,
                }}
              >
                {isComplete ? "Complete" : "Skin Barrier"}
              </Text>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: "500",
                  color: "#fce4ec",
                  lineHeight: 28,
                }}
              >
                {isComplete ? "🎉 All Done!" : "Stay Hydrated"}
              </Text>
            </View>
            <Droplets size={32} color="#fce4ec" strokeWidth={2} />
          </View>
        )}

        {/* Add Step Button */}
        <TouchableOpacity
          onPress={() => setShowAddModal(true)}
          style={{
            marginTop: 24,
            borderWidth: 2.5,
            borderColor: "#fce4ec",
            borderRadius: 999,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            backgroundColor: "#fce4ec",
          }}
        >
          <Plus size={20} color="#4a0e1c" strokeWidth={2.5} />
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#4a0e1c" }}>
            Add Step
          </Text>
        </TouchableOpacity>

        {/* Share Button */}
        <TouchableOpacity
          onPress={shareRoutine}
          style={{
            marginTop: 12,
            borderWidth: 2.5,
            borderColor: "#fce4ec",
            borderRadius: 999,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Share2 size={20} color="#fce4ec" strokeWidth={2.5} />
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#fce4ec" }}>
            Share Routine
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add Step Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: "#4a0e1c",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingTop: 24,
              paddingBottom: insets.bottom + 24,
              paddingHorizontal: 20,
              borderTopWidth: 2.5,
              borderColor: "#fce4ec",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 24,
              }}
            >
              <Text
                style={{ fontSize: 24, fontWeight: "600", color: "#fce4ec" }}
              >
                Add Step
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <X size={24} color="#fce4ec" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontSize: 12,
                fontWeight: "500",
                color: "#fce4ec",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: 1,
                opacity: 0.8,
              }}
            >
              Step Name
            </Text>
            <TextInput
              value={stepName}
              onChangeText={setStepName}
              placeholder="e.g. Cleanser, Toner, Moisturizer"
              placeholderTextColor="rgba(252, 228, 236, 0.4)"
              style={{
                backgroundColor: "rgba(252, 228, 236, 0.05)",
                borderWidth: 2.5,
                borderColor: "#fce4ec",
                borderRadius: 16,
                padding: 16,
                fontSize: 16,
                color: "#fce4ec",
                marginBottom: 20,
              }}
            />

            <Text
              style={{
                fontSize: 12,
                fontWeight: "500",
                color: "#fce4ec",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: 1,
                opacity: 0.8,
              }}
            >
              Tag (optional)
            </Text>
            <TextInput
              value={stepTag}
              onChangeText={setStepTag}
              placeholder="e.g. WASH, PREP, PROTECT"
              placeholderTextColor="rgba(252, 228, 236, 0.4)"
              style={{
                backgroundColor: "rgba(252, 228, 236, 0.05)",
                borderWidth: 2.5,
                borderColor: "#fce4ec",
                borderRadius: 16,
                padding: 16,
                fontSize: 16,
                color: "#fce4ec",
                marginBottom: 24,
              }}
            />

            <TouchableOpacity
              onPress={addStep}
              style={{
                backgroundColor: "#fce4ec",
                borderRadius: 999,
                padding: 18,
                alignItems: "center",
              }}
            >
              <Text
                style={{ fontSize: 16, fontWeight: "600", color: "#4a0e1c" }}
              >
                Add to {selectedType === "morning" ? "Morning" : "Night"}{" "}
                Routine
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
