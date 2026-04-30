import { View, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Star, Heart, User } from "lucide-react-native";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "expo-router";
import useUser from "@/utils/useUser";
import { useAuth, useRequireAuth } from "@/utils/auth/useAuth";
import { DateBadge } from "@/components/HomePage/DateBadge";
import { NotificationBell } from "@/components/HomePage/NotificationBell";
import { GreetingSection } from "@/components/HomePage/GreetingSection";
import { StreakCard } from "@/components/HomePage/StreakCard";
import { SkinScanSection } from "@/components/HomePage/SkinScanSection";
import { ChatMessage } from "@/components/HomePage/ChatMessage";
import { ChatInput } from "@/components/HomePage/ChatInput";
import { ProductCard } from "@/components/HomePage/ProductCard";
import { FriendActivityItem } from "@/components/HomePage/FriendActivityItem";
import { WishlistItem } from "@/components/HomePage/WishlistItem";
import { SectionHeader } from "@/components/HomePage/SectionHeader";
import { useImagePicker } from "@/utils/useImagePicker";
import { useSkinAnalysis } from "@/utils/useSkinAnalysis";
import { useAIChat } from "@/utils/useAIChat";
import { useGreeting } from "@/utils/useGreeting";
import {
  friendsActivity,
  wishlistItems,
  weekDays,
  streakDays,
} from "@/data/mockData";

export default function HomePage() {
  useRequireAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: user, loading: userLoading } = useUser();
  const { isReady, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const chatScrollRef = useRef(null);

  // Skin scan state
  const [scannedImage, setScannedImage] = useState(null);
  const { takePhoto, pickPhoto } = useImagePicker();
  const { isScanAnalyzing, analyzeSkinPhoto } = useSkinAnalysis();

  // AI Chat
  const {
    messages,
    inputText,
    setInputText,
    streamingMessage,
    isAiLoading,
    sendMessage,
    addMessage,
  } = useAIChat([
    {
      role: "assistant",
      content:
        "Based on your latest scan, your skin barrier is showing signs of improvement. However, I noticed some slight dehydration. I've updated your routine recommendations below.",
    },
  ]);

  // Greeting
  const { dayOfMonth, month, greeting } = useGreeting();

  // Current day for streak
  const currentDate = new Date();
  const currentDayIndex = (currentDate.getDay() + 6) % 7;

  const handleTakePhoto = async () => {
    const uri = await takePhoto();
    if (uri) {
      setScannedImage(uri);
      await analyzeSkinPhoto(uri, (analysisMessage) => {
        addMessage(analysisMessage);
      });
    }
  };

  const handlePickPhoto = async () => {
    const uri = await pickPhoto();
    if (uri) {
      setScannedImage(uri);
      await analyzeSkinPhoto(uri, (analysisMessage) => {
        addMessage(analysisMessage);
      });
    }
  };

  const removeScannedImage = () => {
    setScannedImage(null);
  };

  useEffect(() => {
    if (isReady && isAuthenticated && user) {
      fetchProducts();
    } else if (isReady && !isAuthenticated) {
      setLoading(false);
    }
  }, [isReady, isAuthenticated, user]);

  const fetchProducts = async () => {
    try {
      const response = await fetch("/api/products");
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products || []);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!isReady || userLoading || loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#491624",
        }}
        testID="activity-indicator"
      >
        <ActivityIndicator size="large" color="#F7D1D7" />
      </View>
    );
  }

  const userName = user?.name?.split(" ")[0] || "Friend";

  return (
    <View style={{ flex: 1, backgroundColor: "#491624" }}>
      <StatusBar style="light" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Date Badge and Greeting */}
        <View style={{ marginBottom: 24 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 20,
            }}
          >
            <DateBadge dayOfMonth={dayOfMonth} month={month} />
            <NotificationBell />
          </View>

          <GreetingSection greeting={greeting} userName={userName} />
        </View>

        {/* Streak Card */}
        <StreakCard
          streakDays={streakDays}
          weekDays={weekDays}
          currentDayIndex={currentDayIndex}
        />

        {/* Skin Concierge with Claude AI */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader icon={Star} title="Skin Concierge" />

          <View
            style={{
              borderRadius: 32,
              padding: 1.5,
              borderWidth: 2.5,
              borderColor: "rgba(247,209,215,0.2)",
            }}
          >
            <View
              style={{
                backgroundColor: "rgba(73,22,36,0.5)",
                borderRadius: 28,
                padding: 20,
                gap: 16,
              }}
            >
              {/* Skin Scan Section */}
              <SkinScanSection
                scannedImage={scannedImage}
                isScanAnalyzing={isScanAnalyzing}
                onTakePhoto={handleTakePhoto}
                onPickPhoto={handlePickPhoto}
                onRemoveImage={removeScannedImage}
              />

              {/* Chat Messages */}
              <ScrollView
                ref={chatScrollRef}
                style={{ maxHeight: 400 }}
                contentContainerStyle={{ gap: 12 }}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() =>
                  chatScrollRef.current?.scrollToEnd({ animated: true })
                }
              >
                {messages.map((msg, index) => (
                  <ChatMessage key={index} message={msg} />
                ))}

                {/* Streaming message */}
                {streamingMessage && (
                  <ChatMessage
                    message={{ role: "assistant", content: streamingMessage }}
                  />
                )}

                {/* Loading indicator */}
                {isAiLoading && !streamingMessage && (
                  <View style={{ flexDirection: "row", gap: 12 }}>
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
                      <ActivityIndicator size="small" color="#491624" />
                    </View>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: "rgba(255,255,255,0.1)",
                        borderRadius: 16,
                        borderTopLeftRadius: 0,
                        padding: 16,
                        borderWidth: 2.5,
                        borderColor: "rgba(255,255,255,0.05)",
                      }}
                    >
                      <ActivityIndicator size="small" color="#F7D1D7" />
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Input */}
              <ChatInput
                value={inputText}
                onChangeText={setInputText}
                onSubmit={sendMessage}
                disabled={isAiLoading}
              />
            </View>
          </View>
        </View>

        {/* Recommended Products */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            title="Recommended for You"
            onSeeAll={() => router.push("/(tabs)/products")}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: 16, paddingRight: 20 }}
          >
            {products.slice(0, 5).map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}

            {products.length === 0 && (
              <View
                style={{
                  width: 220,
                  height: 320,
                  backgroundColor: "#5D1C2E",
                  borderRadius: 28,
                  padding: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2.5,
                  borderColor: "rgba(255,255,255,0.05)",
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    color: "rgba(255,255,255,0.5)",
                    textAlign: "center",
                  }}
                >
                  Add products to get personalized recommendations
                </Text>
              </View>
            )}
          </ScrollView>
        </View>

        {/* Friends Activity Feed */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader
            icon={User}
            title="Friends Activity"
            onSeeAll={() => {}}
          />

          <View style={{ gap: 12 }}>
            {friendsActivity.map((friend) => (
              <FriendActivityItem key={friend.id} friend={friend} />
            ))}
          </View>
        </View>

        {/* Wishlist */}
        <View style={{ marginBottom: 24 }}>
          <SectionHeader icon={Heart} title="My Wishlist" onSeeAll={() => {}} />

          <View style={{ gap: 12 }}>
            {wishlistItems.map((item) => (
              <WishlistItem key={item.id} item={item} />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
