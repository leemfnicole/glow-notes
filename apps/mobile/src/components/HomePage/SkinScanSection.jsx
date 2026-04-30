import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { Camera, Image as ImageIcon, X, Sparkles } from "lucide-react-native";

export function SkinScanSection({
  scannedImage,
  isScanAnalyzing,
  onTakePhoto,
  onPickPhoto,
  onRemoveImage,
}) {
  return (
    <View style={{ gap: 12 }}>
      {scannedImage ? (
        // Show scanned image
        <View
          style={{
            backgroundColor: "rgba(255,255,255,0.05)",
            borderRadius: 20,
            padding: 12,
            borderWidth: 2.5,
            borderColor: "rgba(247,209,215,0.2)",
          }}
        >
          <View style={{ position: "relative" }}>
            <Image
              source={{ uri: scannedImage }}
              style={{
                width: "100%",
                height: 200,
                borderRadius: 16,
              }}
              contentFit="cover"
            />

            {/* Remove button */}
            <TouchableOpacity
              onPress={onRemoveImage}
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: "rgba(0,0,0,0.7)",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 2.5,
                borderColor: "rgba(255,255,255,0.2)",
              }}
            >
              <X size={18} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Analyzing overlay - no border changes needed */}
            {isScanAnalyzing && (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: "rgba(73,22,36,0.8)",
                  borderRadius: 16,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                }}
              >
                <Sparkles size={32} color="#F7D1D7" />
                <Text
                  style={{
                    color: "#F7D1D7",
                    fontSize: 14,
                    fontWeight: "600",
                  }}
                >
                  Analyzing your skin...
                </Text>
                <ActivityIndicator size="small" color="#F7D1D7" />
              </View>
            )}
          </View>

          <Text
            style={{
              marginTop: 12,
              fontSize: 12,
              color: "rgba(255,255,255,0.6)",
              textAlign: "center",
            }}
          >
            Latest skin scan
          </Text>
        </View>
      ) : (
        // Show scan options
        <View
          style={{
            flexDirection: "row",
            gap: 12,
          }}
        >
          {/* Take Photo Button */}
          <TouchableOpacity
            onPress={onTakePhoto}
            style={{
              flex: 1,
              backgroundColor: "rgba(247,209,215,0.15)",
              borderRadius: 20,
              padding: 16,
              alignItems: "center",
              gap: 8,
              borderWidth: 2.5,
              borderColor: "rgba(247,209,215,0.3)",
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: "#F7D1D7",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Camera size={24} color="#491624" />
            </View>
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              Take Photo
            </Text>
            <Text
              style={{
                color: "rgba(255,255,255,0.5)",
                fontSize: 10,
                textAlign: "center",
              }}
            >
              Scan your skin
            </Text>
          </TouchableOpacity>

          {/* Upload Photo Button */}
          <TouchableOpacity
            onPress={onPickPhoto}
            style={{
              flex: 1,
              backgroundColor: "rgba(255,255,255,0.05)",
              borderRadius: 20,
              padding: 16,
              alignItems: "center",
              gap: 8,
              borderWidth: 2.5,
              borderColor: "rgba(255,255,255,0.1)",
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: "rgba(247,209,215,0.2)",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 2.5,
                borderColor: "rgba(247,209,215,0.3)",
              }}
            >
              <ImageIcon size={24} color="#F7D1D7" />
            </View>
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              Upload Photo
            </Text>
            <Text
              style={{
                color: "rgba(255,255,255,0.5)",
                fontSize: 10,
                textAlign: "center",
              }}
            >
              From gallery
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
