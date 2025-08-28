<template>
  <div class="weather-widget" :aria-label="ariaLabel" aria-live="polite" role="group">
    <span class="icon" :title="desc">
      <!-- 简化的主题自适应图标，使用 currentColor -->
      <svg v-if="icon === 'sun'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="4"></circle>
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
      </svg>
      <svg v-else-if="icon === 'partly'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 7a5 5 0 0 1 9 3"></path>
        <path d="M3 16a5 5 0 0 0 5 5h7a4 4 0 0 0 0-8h-1"></path>
      </svg>
      <svg v-else-if="icon === 'cloud'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.31 1.5A4.5 4.5 0 0 0 6.5 19h11z"></path>
      </svg>
      <svg v-else-if="icon === 'rain'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17.5 18a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.31 1.5A4.5 4.5 0 0 0 6.5 18h11z"></path>
        <path d="M8 20l.5-1M12 21l.5-1M16 20l.5-1"></path>
      </svg>
      <svg v-else-if="icon === 'storm'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17.5 18a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.31 1.5A4.5 4.5 0 0 0 6.5 18h11z"></path>
        <path d="M13 14l-3 6 5-3-2 4"></path>
      </svg>
      <svg v-else-if="icon === 'snow'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2v20M4 6l16 12M4 18L20 6"></path>
      </svg>
      <svg v-else-if="icon === 'fog'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 12h18M4 16h16M6 20h12M7 8h10"></path>
      </svg>
      <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    </span>

    <span class="temp" v-if="!loading && tempDisplay !== '-'">{{ tempDisplay }}</span>
    <span class="loading" v-else>—</span>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

type Unit = 'metric' | 'imperial';

const props = withDefaults(defineProps<{
  city?: string;
  unit?: Unit;
  refreshMs?: number; // 默认10分钟
  useGeolocation?: boolean;
}>(), {
  unit: 'metric',
  refreshMs: 600000,
  useGeolocation: true
});

const loading = ref<boolean>(true);
const tempC = ref<number | null>(null);
const weatherCode = ref<number | null>(null);
const desc = ref<string>('—');

const ariaLabel = computed(() => {
  if (loading.value) return '天气信息加载中';
  return `天气：${desc.value}，温度：${tempDisplay.value}`;
});

const toIcon = (code: number | null): 'sun'|'partly'|'cloud'|'rain'|'storm'|'snow'|'fog'|'unknown' => {
  if (code === null) return 'unknown';
  // Open-Meteo weathercode mapping (simplified)
  if ([0].includes(code)) return 'sun'; // Clear
  if ([1, 2].includes(code)) return 'partly';
  if ([3].includes(code)) return 'cloud';
  if ([45, 48].includes(code)) return 'fog';
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return 'rain';
  if ([71,73,75,77,85,86].includes(code)) return 'snow';
  if ([95,96,99].includes(code)) return 'storm';
  return 'unknown';
};

const icon = computed(() => toIcon(weatherCode.value));

const tempDisplay = computed(() => {
  if (tempC.value === null) return '-';
  const t = props.unit === 'imperial' ? (tempC.value * 9/5 + 32) : tempC.value;
  const rounded = Math.round(t);
  return `${rounded}°${props.unit === 'imperial' ? 'F' : 'C'}`;
});

async function fetchByCoords(lat: number, lon: number) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather fetch failed');
  const data = await res.json();
  const cw = data?.current_weather;
  tempC.value = typeof cw?.temperature === 'number' ? cw.temperature : null;
  weatherCode.value = typeof cw?.weathercode === 'number' ? cw.weathercode : null;
  desc.value = codeToZh(weatherCode.value);
}

async function geocodeCity(name: string): Promise<{ lat: number, lon: number } | null> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=zh&format=json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const item = data?.results?.[0];
  if (!item) return null;
  return { lat: item.latitude, lon: item.longitude };
}

function codeToZh(code: number | null): string {
  if (code === null) return '未知';
  const m: Record<number | string, string> = {
    0: '晴',
    1: '多云',
    2: '间云',
    3: '阴',
    45: '雾',
    48: '雾凇',
    51: '小毛毛雨',
    53: '中毛毛雨',
    55: '大毛毛雨',
    56: '小冻毛毛雨',
    57: '大冻毛毛雨',
    61: '小雨',
    63: '中雨',
    65: '大雨',
    66: '小冻雨',
    67: '大冻雨',
    71: '小雪',
    73: '中雪',
    75: '大雪',
    77: '雪粒',
    80: '小阵雨',
    81: '中阵雨',
    82: '暴阵雨',
    85: '小阵雪',
    86: '大阵雪',
    95: '雷暴',
    96: '雷暴伴小冰雹',
    99: '雷暴伴大冰雹',
  };
  return m[code] ?? '天气';
}

let timerId: number | null = null;

async function refresh() {
  try {
    loading.value = true;
    // geolocation 优先
    if (props.useGeolocation && 'geolocation' in navigator) {
      await new Promise<void>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              await fetchByCoords(pos.coords.latitude, pos.coords.longitude);
              resolve();
            } catch (e) { reject(e); }
          },
          (err) => {
            // 回退到城市名
            if (props.city) {
              geocodeCity(props.city).then(async (loc) => {
                if (loc) {
                  fetchByCoords(loc.lat, loc.lon).then(() => resolve()).catch(reject);
                } else {
                  reject(err);
                }
              });
            } else {
              reject(err);
            }
          },
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 5 * 60 * 1000 }
        );
      });
    } else if (props.city) {
      const loc = await geocodeCity(props.city);
      if (loc) await fetchByCoords(loc.lat, loc.lon);
      else throw new Error('geocode failed');
    }
  } catch (e) {
    // 静默失败，展示占位
    console.warn('[WeatherWidget] 加载失败：', e);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await refresh();
  // 定时刷新
  if (props.refreshMs && props.refreshMs > 0) {
    timerId = window.setInterval(refresh, props.refreshMs);
  }
});

onBeforeUnmount(() => {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
});
</script>

<style scoped>
.weather-widget {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-1);
}
.icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  filter: drop-shadow(0 0 4px color-mix(in srgb, var(--primary) 25%, transparent));
}
.temp {
  font-variant-numeric: tabular-nums;
  opacity: .95;
}
.loading {
  opacity: .6;
}
</style>