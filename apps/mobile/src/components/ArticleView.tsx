import { useRef } from "react";
import { Linking, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import { API_URL } from "@/config";

/**
 * Shows CMS content (blog posts, service descriptions) as HTML.
 * JavaScript is off; tapping a link opens it in the phone's browser.
 */
export function ArticleView({ html }: { html: string }) {
  const loaded = useRef(false);

  return (
    <WebView
      style={styles.webview}
      originWhitelist={["*"]}
      source={{ html, baseUrl: `${API_URL}/` }}
      javaScriptEnabled={false}
      domStorageEnabled={false}
      allowsInlineMediaPlayback
      setSupportMultipleWindows={false}
      onLoadEnd={() => {
        loaded.current = true;
      }}
      onShouldStartLoadWithRequest={(req) => {
        // Let the article itself and embedded frames load; send link taps to the browser.
        if (!loaded.current || req.isTopFrame === false) return true;
        if (/^(https?|mailto|tel):/i.test(req.url)) void Linking.openURL(req.url);
        return false;
      }}
    />
  );
}

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: "#fff" },
});
