import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

export function useNotificationListener(enabled: boolean) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled || Platform.OS === "web") return;

    let active = true;
    let lastHandled: string | null = null;

    function handleResponse(response: Notifications.NotificationResponse) {
      if (!active) return;

      const id = response.notification.request.identifier;
      if (id === lastHandled) return;
      lastHandled = id;

      const data = response.notification.request.content.data;

      if (data?.screen === "activity") {
        router.navigate("/(app)/activity");
      }

      void Notifications.clearLastNotificationResponseAsync();
    }

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response && active) {
          handleResponse(response);
        }
      })
      .catch(console.warn);

    return () => {
      active = false;
      subscription.remove();
    };
  }, [enabled, router]);
}
