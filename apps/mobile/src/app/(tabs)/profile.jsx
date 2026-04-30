import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  LogOut,
  User as UserIcon,
  Settings,
  Menu,
  UserPlus,
  Users,
  X,
  Check,
  Share2,
} from "lucide-react-native";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "expo-router";
import useUser from "@/utils/useUser";
import { useAuth, useRequireAuth } from "@/utils/auth/useAuth";

export default function ProfilePage() {
  useRequireAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: user } = useUser();
  const { signOut } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showSharedItemsModal, setShowSharedItemsModal] = useState(false);
  const [friendEmail, setFriendEmail] = useState("");
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [sharedItems, setSharedItems] = useState({ products: [] });
  const [friendsLoading, setFriendsLoading] = useState(false);

  // Get current date for header
  const now = new Date();
  const day = now.getDate();
  const month = now
    .toLocaleDateString("en-US", { month: "short" })
    .toUpperCase();

  const fetchProfile = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await fetch("/api/profile");
      if (response.ok) {
        const data = await response.json();
        setProfile(data.profile);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const fetchFriends = async () => {
    setFriendsLoading(true);
    try {
      const response = await fetch("/api/friends");
      if (response.ok) {
        const data = await response.json();
        setFriends(data.friends || []);
        setPendingRequests(data.pendingRequests || []);
        setSentRequests(data.sentRequests || []);
      }
    } catch (error) {
      console.error("Error fetching friends:", error);
    } finally {
      setFriendsLoading(false);
    }
  };

  const fetchSharedItems = async () => {
    try {
      const response = await fetch("/api/shares?type=received");
      if (response.ok) {
        const data = await response.json();
        setSharedItems(data);
      }
    } catch (error) {
      console.error("Error fetching shared items:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleAddFriend = async () => {
    if (!friendEmail.trim()) return;

    try {
      const response = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendEmail: friendEmail.trim() }),
      });

      const data = await response.json();

      if (response.ok) {
        setFriendEmail("");
        setShowAddFriendModal(false);
        alert("Friend request sent!");
        fetchFriends();
      } else {
        alert(data.error || "Failed to send friend request");
      }
    } catch (error) {
      console.error("Error adding friend:", error);
      alert("Failed to send friend request");
    }
  };

  const handleFriendRequest = async (friendshipId, action) => {
    try {
      const response = await fetch("/api/friends", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendshipId, action }),
      });

      if (response.ok) {
        fetchFriends();
      }
    } catch (error) {
      console.error("Error handling friend request:", error);
    }
  };

  const handleRemoveFriend = async (friendshipId) => {
    try {
      const response = await fetch(`/api/friends?id=${friendshipId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchFriends();
      }
    } catch (error) {
      console.error("Error removing friend:", error);
    }
  };

  const handleSignOut = async () => {
    await signOut();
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

  const skinTypes = {
    oily: "Oily",
    dry: "Dry",
    combination: "Combination",
    sensitive: "Sensitive",
    normal: "Normal",
  };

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
        {/* Header with Date Badge */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 32,
          }}
        >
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

          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text
              style={{
                fontSize: 40,
                fontWeight: "500",
                color: "#fce4ec",
                letterSpacing: -1,
                lineHeight: 44,
              }}
            >
              Profile
            </Text>
          </View>
        </View>

        {/* Profile Info */}
        <View style={{ alignItems: "center", marginBottom: 32 }}>
          {profile?.profile_image_url ? (
            <Image
              source={{ uri: profile.profile_image_url }}
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                borderWidth: 2.5,
                borderColor: "#fce4ec",
                marginBottom: 16,
              }}
            />
          ) : (
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                borderWidth: 2.5,
                borderColor: "#fce4ec",
                backgroundColor: "rgba(252, 228, 236, 0.05)",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <UserIcon
                size={40}
                color="#fce4ec"
                strokeWidth={2.5}
                opacity={0.6}
              />
            </View>
          )}
          <Text
            style={{
              fontSize: 24,
              fontWeight: "500",
              color: "#fce4ec",
              marginBottom: 4,
            }}
          >
            {profile?.name || user?.name || "User"}
          </Text>
          <Text style={{ fontSize: 14, color: "#fce4ec", opacity: 0.7 }}>
            {profile?.email || user?.email}
          </Text>
        </View>

        {/* Skin Information */}
        <View
          style={{
            borderWidth: 2.5,
            borderColor: "#fce4ec",
            borderRadius: 24,
            padding: 20,
            marginBottom: 20,
            backgroundColor: "rgba(252, 228, 236, 0.05)",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "500",
              color: "#fce4ec",
              marginBottom: 16,
              textTransform: "uppercase",
              letterSpacing: 1,
              opacity: 0.8,
            }}
          >
            Skin Information
          </Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 14, color: "#fce4ec", opacity: 0.8 }}>
              Skin Type
            </Text>
            <View
              style={{
                borderWidth: 1.5,
                borderColor: "#fce4ec",
                paddingHorizontal: 16,
                paddingVertical: 6,
                borderRadius: 999,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "500",
                  color: "#fce4ec",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {profile?.skin_type ? skinTypes[profile.skin_type] : "Not set"}
              </Text>
            </View>
          </View>
        </View>

        {/* Friends Section */}
        <View
          style={{
            borderWidth: 2.5,
            borderColor: "#fce4ec",
            borderRadius: 24,
            padding: 20,
            marginBottom: 20,
            backgroundColor: "rgba(252, 228, 236, 0.05)",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "500",
              color: "#fce4ec",
              marginBottom: 16,
              textTransform: "uppercase",
              letterSpacing: 1,
              opacity: 0.8,
            }}
          >
            Friends & Sharing
          </Text>

          <TouchableOpacity
            onPress={() => setShowAddFriendModal(true)}
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 999,
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <UserPlus size={20} color="#fce4ec" strokeWidth={2.5} />
            <Text style={{ fontSize: 14, fontWeight: "600", color: "#fce4ec" }}>
              Add Friend
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              fetchFriends();
              setShowFriendsModal(true);
            }}
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 999,
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
              gap: 10,
            }}
          >
            <Users size={20} color="#fce4ec" strokeWidth={2.5} />
            <Text style={{ fontSize: 14, fontWeight: "600", color: "#fce4ec" }}>
              My Friends
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              fetchSharedItems();
              setShowSharedItemsModal(true);
            }}
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 999,
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            <Share2 size={20} color="#fce4ec" strokeWidth={2.5} />
            <Text style={{ fontSize: 14, fontWeight: "600", color: "#fce4ec" }}>
              Shared with Me
            </Text>
          </TouchableOpacity>
        </View>

        {/* Actions */}
        <View style={{ gap: 12 }}>
          <TouchableOpacity
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 999,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <Settings size={22} color="#fce4ec" strokeWidth={2.5} />
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#fce4ec" }}>
              Settings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSignOut}
            style={{
              backgroundColor: "#fce4ec",
              borderRadius: 999,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <LogOut size={22} color="#4a0e1c" strokeWidth={2.5} />
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#4a0e1c" }}>
              Sign Out
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Add Friend Modal */}
      <Modal
        visible={showAddFriendModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddFriendModal(false)}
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
              borderTopWidth: 2.5,
              borderColor: "#fce4ec",
              paddingTop: 24,
              paddingBottom: insets.bottom + 24,
              paddingHorizontal: 20,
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
                Add Friend
              </Text>
              <TouchableOpacity onPress={() => setShowAddFriendModal(false)}>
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
              Friend's Email
            </Text>
            <TextInput
              value={friendEmail}
              onChangeText={setFriendEmail}
              placeholder="friend@example.com"
              placeholderTextColor="rgba(252, 228, 236, 0.4)"
              keyboardType="email-address"
              autoCapitalize="none"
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
              onPress={handleAddFriend}
              disabled={!friendEmail.trim()}
              style={{
                backgroundColor: friendEmail.trim()
                  ? "#fce4ec"
                  : "rgba(252, 228, 236, 0.2)",
                borderRadius: 999,
                padding: 18,
                alignItems: "center",
                borderWidth: 2.5,
                borderColor: friendEmail.trim()
                  ? "#fce4ec"
                  : "rgba(252, 228, 236, 0.3)",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: friendEmail.trim()
                    ? "#4a0e1c"
                    : "rgba(252, 228, 236, 0.4)",
                }}
              >
                Send Friend Request
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Friends List Modal - keep structure but update colors to match brutalist design */}
      <Modal
        visible={showFriendsModal}
        animationType="slide"
        onRequestClose={() => setShowFriendsModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: "#4a0e1c" }}>
          <StatusBar style="light" />
          <View
            style={{
              paddingTop: insets.top + 20,
              paddingHorizontal: 20,
              paddingBottom: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: "600", color: "#fce4ec" }}>
              Friends
            </Text>
            <TouchableOpacity onPress={() => setShowFriendsModal(false)}>
              <X size={28} color="#fce4ec" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: insets.bottom + 40,
            }}
            showsVerticalScrollIndicator={false}
          >
            {friendsLoading ? (
              <ActivityIndicator
                size="large"
                color="#fce4ec"
                style={{ marginTop: 40 }}
              />
            ) : (
              <>
                {/* Pending Requests */}
                {pendingRequests.length > 0 && (
                  <View style={{ marginBottom: 24 }}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: "#fce4ec",
                        marginBottom: 12,
                      }}
                    >
                      Pending Requests ({pendingRequests.length})
                    </Text>
                    {pendingRequests.map((request) => (
                      <View
                        key={request.friendship_id}
                        style={{
                          backgroundColor: "#5D4046",
                          borderRadius: 16,
                          padding: 16,
                          marginBottom: 12,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginBottom: 12,
                          }}
                        >
                          <View
                            style={{
                              width: 50,
                              height: 50,
                              borderRadius: 25,
                              backgroundColor: "#4A2C2F",
                              alignItems: "center",
                              justifyContent: "center",
                              marginRight: 12,
                            }}
                          >
                            <UserIcon
                              size={24}
                              color="#D4B5A0"
                              strokeWidth={2}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                fontSize: 16,
                                fontWeight: "500",
                                color: "#FFFFFF",
                              }}
                            >
                              {request.requester_name || "User"}
                            </Text>
                            <Text style={{ fontSize: 13, color: "#D4B5A0" }}>
                              {request.requester_email}
                            </Text>
                          </View>
                        </View>
                        <View style={{ flexDirection: "row", gap: 8 }}>
                          <TouchableOpacity
                            onPress={() =>
                              handleFriendRequest(
                                request.friendship_id,
                                "accept",
                              )
                            }
                            style={{
                              flex: 1,
                              backgroundColor: "#F5E6D3",
                              borderRadius: 10,
                              padding: 12,
                              flexDirection: "row",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 6,
                            }}
                          >
                            <Check size={18} color="#4A2C2F" strokeWidth={2} />
                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: "600",
                                color: "#4A2C2F",
                              }}
                            >
                              Accept
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() =>
                              handleFriendRequest(
                                request.friendship_id,
                                "decline",
                              )
                            }
                            style={{
                              flex: 1,
                              backgroundColor: "#4A2C2F",
                              borderRadius: 10,
                              padding: 12,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: "600",
                                color: "#D4B5A0",
                              }}
                            >
                              Decline
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Sent Requests */}
                {sentRequests.length > 0 && (
                  <View style={{ marginBottom: 24 }}>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: "#fce4ec",
                        marginBottom: 12,
                      }}
                    >
                      Sent Requests ({sentRequests.length})
                    </Text>
                    {sentRequests.map((request) => (
                      <View
                        key={request.friendship_id}
                        style={{
                          backgroundColor: "#5D4046",
                          borderRadius: 16,
                          padding: 16,
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 12,
                        }}
                      >
                        <View
                          style={{
                            width: 50,
                            height: 50,
                            borderRadius: 25,
                            backgroundColor: "#4A2C2F",
                            alignItems: "center",
                            justifyContent: "center",
                            marginRight: 12,
                          }}
                        >
                          <UserIcon size={24} color="#D4B5A0" strokeWidth={2} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontSize: 16,
                              fontWeight: "500",
                              color: "#FFFFFF",
                            }}
                          >
                            {request.friend_name || "User"}
                          </Text>
                          <Text style={{ fontSize: 13, color: "#D4B5A0" }}>
                            Pending...
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Friends List */}
                {friends.length > 0 && (
                  <View>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "600",
                        color: "#fce4ec",
                        marginBottom: 12,
                      }}
                    >
                      My Friends ({friends.length})
                    </Text>
                    {friends.map((friend) => (
                      <View
                        key={friend.friendship_id}
                        style={{
                          backgroundColor: "#5D4046",
                          borderRadius: 16,
                          padding: 16,
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 12,
                        }}
                      >
                        <View
                          style={{
                            width: 50,
                            height: 50,
                            borderRadius: 25,
                            backgroundColor: "#4A2C2F",
                            alignItems: "center",
                            justifyContent: "center",
                            marginRight: 12,
                          }}
                        >
                          <UserIcon size={24} color="#D4B5A0" strokeWidth={2} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontSize: 16,
                              fontWeight: "500",
                              color: "#FFFFFF",
                            }}
                          >
                            {friend.friend_name || "User"}
                          </Text>
                          <Text style={{ fontSize: 13, color: "#D4B5A0" }}>
                            {friend.friend_email}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            handleRemoveFriend(friend.friendship_id)
                          }
                          style={{ padding: 8 }}
                        >
                          <X size={20} color="#D4B5A0" strokeWidth={2} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}

                {friends.length === 0 &&
                  pendingRequests.length === 0 &&
                  sentRequests.length === 0 && (
                    <View style={{ alignItems: "center", marginTop: 60 }}>
                      <Text
                        style={{
                          fontSize: 16,
                          color: "#D4B5A0",
                          textAlign: "center",
                        }}
                      >
                        No friends yet. Add friends to share your routines and
                        products!
                      </Text>
                    </View>
                  )}
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Shared Items Modal - keep structure but update colors */}
      <Modal
        visible={showSharedItemsModal}
        animationType="slide"
        onRequestClose={() => setShowSharedItemsModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: "#4a0e1c" }}>
          <StatusBar style="light" />
          <View
            style={{
              paddingTop: insets.top + 20,
              paddingHorizontal: 20,
              paddingBottom: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: "600", color: "#fce4ec" }}>
              Shared with Me
            </Text>
            <TouchableOpacity onPress={() => setShowSharedItemsModal(false)}>
              <X size={28} color="#fce4ec" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: insets.bottom + 40,
            }}
            showsVerticalScrollIndicator={false}
          >
            {sharedItems.products && sharedItems.products.length > 0 ? (
              <View>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#fce4ec",
                    marginBottom: 12,
                  }}
                >
                  Products
                </Text>
                {sharedItems.products.map((item) => (
                  <View
                    key={item.share_id}
                    style={{
                      backgroundColor: "#5D4046",
                      borderRadius: 16,
                      padding: 16,
                      marginBottom: 12,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        color: "#D4B5A0",
                        marginBottom: 8,
                      }}
                    >
                      Shared by {item.shared_by_name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "500",
                        color: "#FFFFFF",
                        marginBottom: 4,
                      }}
                    >
                      {item.name}
                    </Text>
                    {item.brand && (
                      <Text style={{ fontSize: 14, color: "#D4B5A0" }}>
                        {item.brand}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ alignItems: "center", marginTop: 60 }}>
                <Text
                  style={{
                    fontSize: 16,
                    color: "#D4B5A0",
                    textAlign: "center",
                  }}
                >
                  No items shared with you yet
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
