import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { useNow } from "@/components/native";
import { Chip, LoadFailed, PressRow, SkeletonRows } from "@/components/pw/Parts";
import { listNews, type ListNewsOutput } from "@/lib/api.gen";
import { NEWS_CATEGORIES, timeAgo } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabPadding } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Item = ListNewsOutput["items"][number];

const open = (url: string) => {
  WebBrowser.openBrowserAsync(url).catch(() => {});
};

function Lead({ item, now }: { item: Item; now: number }) {
  return (
    <PressRow accessibilityLabel={item.title} onPress={() => open(item.url)} className="gap-item">
      {item.imageUrl ? (
        <Image
          source={{ uri: item.imageUrl }}
          style={{
            width: "100%",
            aspectRatio: 16 / 9,
            borderRadius: 22,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: "rgba(255,255,255,0.1)",
          }}
          contentFit="cover"
          transition={200}
        />
      ) : null}
      <Text className="font-cond text-[13px] uppercase tracking-widest text-primary">
        {NEWS_CATEGORIES[item.category] ?? "Motorsport"} · {timeAgo(item.publishedAt, now)}
      </Text>
      <Text className="font-display text-[30px] uppercase leading-[34px] text-foreground">{item.title}</Text>
      {item.summary ? (
        <Text numberOfLines={3} className="font-body text-[15px] leading-[21px] text-muted-foreground">
          {item.summary}
        </Text>
      ) : null}
    </PressRow>
  );
}

function Row({ item, now }: { item: Item; now: number }) {
  return (
    <PressRow accessibilityLabel={item.title} onPress={() => open(item.url)} className="flex-row gap-item py-item">
      <View className="flex-1 gap-inline">
        <Text className="font-cond text-[13px] uppercase tracking-widest text-muted-foreground">
          {NEWS_CATEGORIES[item.category] ?? "Motorsport"} · {timeAgo(item.publishedAt, now)}
        </Text>
        <Text numberOfLines={3} className="font-bodysemi text-[17px] leading-[22px] text-foreground">
          {item.title}
        </Text>
      </View>
      {item.imageUrl ? (
        <Image
          source={{ uri: item.imageUrl }}
          style={{ width: 104, height: 78, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.1)" }}
          contentFit="cover"
          transition={200}
        />
      ) : null}
    </PressRow>
  );
}

export default function NewsScreen() {
  const [category, setCategory] = useState<string | null>(null);
  const [older, setOlder] = useState<Item[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [ended, setEnded] = useState(false);
  const api = useApi(() => listNews(category ? { category } : {}), category ?? "tutte");
  const padding = useTabPadding();
  const colors = useThemeColors();
  const now = useNow("minute").getTime();
  const { reload } = api;

  // Live feed: while the screen is open, ask again every minute.
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => void reload(), 60_000);
      return () => clearInterval(timer);
    }, [reload]),
  );

  const fresh = api.data?.items ?? [];
  const seen = new Set(fresh.map((item) => item.id));
  const items = [...fresh, ...older.filter((item) => !seen.has(item.id))];
  const categories = api.data?.categories ?? [];

  const pick = (next: string | null) => {
    setCategory(next);
    setOlder([]);
    setEnded(false);
  };

  const loadMore = async () => {
    const last = items[items.length - 1];
    if (!last || loadingMore || ended || items.length < 30) return;
    setLoadingMore(true);
    try {
      const page = await listNews(category ? { category, before: last.publishedAt } : { before: last.publishedAt });
      if (page.items.length === 0) setEnded(true);
      setOlder((current) => [...current, ...page.items]);
    } catch {
      setEnded(true);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={{ ...readable, ...padding, paddingHorizontal: 20 }}
      data={items.slice(1)}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={api.refreshing} onRefresh={api.refresh} tintColor={colors.primary} />}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={
        <View className="gap-inset pb-stack">
          <View className="flex-row items-end justify-between">
            <Text accessibilityRole="header" className="font-display text-[44px] uppercase leading-[52px] text-foreground">
              Notizie
            </Text>
            <View className="mb-[14px] flex-row items-center gap-stack">
              <View className="h-[8px] w-[8px] rounded-full bg-primary" />
              <Text className="font-cond text-[15px] uppercase tracking-widest text-muted-foreground">In diretta</Text>
            </View>
          </View>
          {categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
            >
              <Chip label="Tutte" selected={category === null} onPress={() => pick(null)} />
              {categories.map((name) => (
                <Chip key={name} label={NEWS_CATEGORIES[name] ?? name} selected={category === name} onPress={() => pick(name)} />
              ))}
            </ScrollView>
          ) : undefined}
          {api.loading ? <SkeletonRows count={5} height={96} /> : undefined}
          {api.failed ? <LoadFailed what="le notizie" onRetry={() => void api.reload()} /> : undefined}
          {items[0] ? <Lead item={items[0]} now={now} /> : undefined}
          {!api.loading && !api.failed && items.length === 0 ? (
            <Text className="font-body text-[17px] leading-[22px] text-muted-foreground">
              Ancora nessuna notizia qui. Tira giù per aggiornare.
            </Text>
          ) : undefined}
        </View>
      }
      ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
      renderItem={({ item }) => <Row item={item} now={now} />}
      ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} /> : undefined}
    />
  );
}
