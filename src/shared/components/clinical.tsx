import React, {useEffect, useState} from 'react';
import {Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View} from 'react-native';
import {Gesture, GestureDetector, GestureHandlerRootView} from 'react-native-gesture-handler';
import Animated, {useAnimatedStyle, useSharedValue, withSpring, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Check, CheckCircle2, Clock, FileText, type LucideIcon, MessageCircle, Phone, Play, Star, TrendingUp, Video, X, XCircle} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {mortality, STATUS_TONE, type Tone, whenOf} from '@/domain/consult';
import type {Attachment, ConsultMode, ConsultStatus, Flock, LabStatus, OutsideStatus, RxStatus} from '@/domain/types';
import type {ConsultRow} from '@/repositories';
import {age, date, dayTime, num} from '@/shared/utils/format';
import {AppText} from './AppText';
import {BarChart, LineChart, useSeriesColors} from './charts';
import {toast} from './toast/toast';
import {Avatar, Card, Pill, Press, useTone} from './ui';

export const MODE_ICON: Record<ConsultMode, LucideIcon> = {CHAT: MessageCircle, VOICE: Phone, VIDEO: Video};

const iconFor = (tone: Tone): LucideIcon => (tone === 'success' ? CheckCircle2 : tone === 'error' || tone === 'neutral' ? XCircle : Clock);

export const StatusPill: React.FC<{status: ConsultStatus}> = ({status}) => {
  const {t} = useTranslation();
  const tone = STATUS_TONE[status];
  return <Pill tone={tone} icon={status === 'BOOKED' ? Check : iconFor(tone)} label={t(`status.${status}`)} />;
};

const RX_TONE: Record<RxStatus, Tone> = {DRAFT: 'warning', ACTIVE: 'info', PARTLY_DISPENSED: 'info', FULLY_DISPENSED: 'success', EXPIRED: 'neutral', CANCELLED: 'neutral', SUPERSEDED: 'neutral'};
export const RxPill: React.FC<{status: RxStatus}> = ({status}) => {
  const {t} = useTranslation();
  return <Pill tone={RX_TONE[status]} icon={status === 'ACTIVE' ? Check : iconFor(RX_TONE[status])} label={t(`rxStatus.${status}`)} />;
};

const LAB_TONE: Record<LabStatus, Tone> = {
  AWAITING_FARMER_CONSENT: 'warning',
  PENDING_PAYMENT: 'warning',
  PICKUP_SCHEDULED: 'info',
  AT_LAB: 'info',
  TESTING: 'info',
  RESULT_READY: 'success',
  DECLINED: 'neutral',
  SAMPLE_REJECTED: 'error',
};
export const LabPill: React.FC<{status: LabStatus}> = ({status}) => {
  const {t} = useTranslation();
  return <Pill tone={LAB_TONE[status]} icon={iconFor(LAB_TONE[status])} label={t(`labStatus.${status}`)} />;
};
export const OutsidePill: React.FC<{status: OutsideStatus}> = ({status}) => {
  const {t} = useTranslation();
  const tone = status === 'UNDER_REVIEW' ? 'warning' : status === 'COUNTERSIGNED' ? 'success' : 'neutral';
  return <Pill tone={tone} icon={iconFor(tone)} label={t(`outsideStatus.${status}`)} />;
};

export const ModePill: React.FC<{mode: ConsultMode}> = ({mode}) => {
  const {t} = useTranslation();
  return <Pill icon={MODE_ICON[mode]} label={t(`mode.${mode}`)} />;
};

export const Stars: React.FC<{value: number; size?: number}> = ({value, size = 14}) => {
  const {colors} = useTheme();
  return (
    <View style={styles.stars} accessible accessibilityLabel={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={size} color={i <= Math.round(value) ? '#F59E0B' : colors.borderStrong} fill={i <= Math.round(value) ? '#F59E0B' : 'transparent'} />
      ))}
    </View>
  );
};

/** A consult in a list: who, which flock, when, how, status. */
export const ConsultCard: React.FC<{row: ConsultRow; onPress: () => void; showFarm?: boolean; footer?: React.ReactNode}> = ({row: {consult: c, farm, flock}, onPress, showFarm = true, footer}) => {
  const {t} = useTranslation();
  return (
    <Card onPress={onPress} label={`${farm.name}, ${t(`status.${c.status}`)}, ${dayTime(whenOf(c))}`}>
      <View style={styles.head}>
        {showFarm ? <Avatar name={farm.farmerName} size={42} /> : null}
        <View style={styles.flex}>
          <AppText variant="bodyMedium" weight="700" numberOfLines={2}>
            {showFarm ? farm.name : c.notes.provisionalDiagnosis || c.question}
          </AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={2} style={styles.sub}>
            {showFarm ? `${farm.farmerName} · ${t(`bird.${flock.birdType}`)}, ${flock.shed}` : c.no}
          </AppText>
        </View>
      </View>
      <View style={styles.pills}>
        <StatusPill status={c.status} />
        <ModePill mode={c.mode} />
        <AppText variant="caption" color="textSecondary" style={styles.when}>
          {dayTime(whenOf(c))}
        </AppText>
      </View>
      {footer}
    </Card>
  );
};

const SAMPLE = {
  farm: require('@/assets/backyard.jpg'),
  birds: require('@/assets/hatCherry.jpg'),
  shed: require('@/assets/backyard.jpg'),
};
export const sourceOf = (a: Pick<Attachment, 'uri' | 'sample'>) => (a.uri ? {uri: a.uri} : SAMPLE[a.sample ?? 'farm']);

/** Full-screen photo: pinch to zoom, drag when zoomed, double tap to switch. */
export const PhotoViewer: React.FC<{photo: Attachment | null; onClose: () => void}> = ({photo, onClose}) => {
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions();
  const scale = useSharedValue(1);
  const base = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({x: 0, y: 0});
  useEffect(() => {
    scale.value = base.value = 1;
    x.value = y.value = 0;
  }, [photo, scale, base, x, y]);
  const settle = () => {
    'worklet';
    if (scale.value <= 1.05) {
      scale.value = withSpring(1);
      x.value = withSpring(0);
      y.value = withSpring(0);
    }
  };
  const pinch = Gesture.Pinch()
    .onStart(() => {
      base.value = scale.value;
    })
    .onUpdate(e => {
      scale.value = Math.max(0.8, Math.min(5, base.value * e.scale));
    })
    .onEnd(settle);
  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      from.value = {x: x.value, y: y.value};
    })
    .onUpdate(e => {
      if (scale.value > 1.05) {
        x.value = from.value.x + e.translationX;
        y.value = from.value.y + e.translationY;
      }
    });
  const double = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      scale.value = withTiming(scale.value > 1.2 ? 1 : 2.5);
      x.value = withTiming(0);
      y.value = withTiming(0);
    });
  const style = useAnimatedStyle(() => ({transform: [{translateX: x.value}, {translateY: y.value}, {scale: scale.value}]}));
  if (!photo) {
    return null;
  }
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.viewer}>
        <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, double)}>
          <Animated.View style={styles.flex}>
            <Animated.Image source={sourceOf(photo)} style={[{width, height}, style]} resizeMode="contain" accessibilityLabel={photo.name} />
          </Animated.View>
        </GestureDetector>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} style={[styles.viewerClose, {top: insets.top + 10}]}>
          <X size={22} color="#FFFFFF" />
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
};

export const Thumb: React.FC<{file: Attachment; size?: number; onPress?: () => void}> = ({file, size = 84, onPress}) => {
  const {colors} = useTheme();
  const t = useTone()('error');
  return (
    <Press onPress={onPress} label={file.name} style={[styles.thumb, {width: size, height: size, backgroundColor: colors.surfaceMuted}]}>
      {file.kind === 'PDF' ? (
        <View style={styles.pdf}>
          <FileText size={26} color={t.fg} />
          <AppText variant="caption" numberOfLines={2} align="center" maxFontSizeMultiplier={1.1}>
            {file.name}
          </AppText>
        </View>
      ) : (
        <Image source={sourceOf(file)} style={styles.cover} />
      )}
      {file.kind === 'VIDEO' ? (
        <View style={styles.play}>
          <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
        </View>
      ) : null}
    </Press>
  );
};

/** Photos, videos and documents in a row. Photos open full screen. */
export const Attachments: React.FC<{files: Attachment[]}> = ({files}) => {
  const {t} = useTranslation();
  const [open, setOpen] = useState<Attachment | null>(null);
  if (!files.length) {
    return null;
  }
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {files.map(f => (
          <Thumb key={f.id} file={f} onPress={() => (f.kind === 'IMAGE' ? setOpen(f) : toast.info(t('room.fileLater')))} />
        ))}
      </ScrollView>
      <PhotoViewer photo={open} onClose={() => setOpen(null)} />
    </>
  );
};

/** Deaths per day and, for egg-laying birds, the production curve: the last 14 days. */
export const FlockTrend: React.FC<{flock: Flock}> = ({flock}) => {
  const {t} = useTranslation();
  const series = useSeriesColors();
  if (!flock.trend.length) {
    return (
      <AppText variant="label" color="textSecondary">
        {t('flock.noTrend')}
      </AppText>
    );
  }
  const label = (i: number, iso: string) => (i % 4 === 1 ? date(iso, false) : '');
  const eggs = flock.trend.some(d => d.eggs !== undefined);
  const pct = flock.trend.map(d => (d.eggs !== undefined && d.birds ? (d.eggs / d.birds) * 100 : null));
  const low = Math.min(...pct.flatMap(p => (p === null ? [] : [p])));
  return (
    <View>
      <AppText variant="label" color="textSecondary">
        {t('flock.deathsChart')}
      </AppText>
      <BarChart
        height={90}
        data={flock.trend.map((d, i) => ({key: d.date, label: label(i, d.date), detail: t('flock.deathsDetail', {date: date(d.date, false), n: d.deaths}), parts: [{value: d.deaths, color: series.bad}]}))}
      />
      {eggs ? (
        <View style={styles.eggs}>
          <AppText variant="label" color="textSecondary">
            {t('flock.eggsChart')}
          </AppText>
          <LineChart
            color={series.CHAT}
            from={Math.max(0, Math.floor(low / 10) * 10 - 10)}
            to={100}
            data={flock.trend.map((d, i) => ({key: d.date, label: label(i, d.date), detail: t('flock.eggsDetail', {date: date(d.date, false), n: num(pct[i] ?? 0, 1)}), value: pct[i]}))}
          />
        </View>
      ) : null}
    </View>
  );
};

export const FlockCard: React.FC<{flock: Flock}> = ({flock}) => {
  const {t} = useTranslation();
  const m = mortality(flock);
  const facts: [string, string][] = [
    [t('flock.now'), num(flock.count)],
    [t('flock.start'), num(flock.startCount)],
    [t('flock.weight'), `${flock.avgWeightKg} kg`],
    [t('flock.deaths14'), num(flock.trend.reduce((s, d) => s + d.deaths, 0))],
  ];
  return (
    <Card>
      <View style={styles.head}>
        <View style={styles.flex}>
          <AppText variant="subtitle" weight="700">
            {flock.shed} · {t(`bird.${flock.birdType}`)}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {age(flock.ageDays)}
          </AppText>
        </View>
        {m.rising ? <Pill tone="error" icon={TrendingUp} label={t('flock.rising')} /> : null}
      </View>
      <View style={styles.facts}>
        {facts.map(([k, v]) => (
          <View key={k} style={styles.fact}>
            <AppText variant="caption" color="textSecondary">
              {k}
            </AppText>
            <AppText variant="subtitle" weight="700">
              {v}
            </AppText>
          </View>
        ))}
      </View>
      <FlockTrend flock={flock} />
    </Card>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  stars: {flexDirection: 'row', gap: 2},
  head: {flexDirection: 'row', alignItems: 'center', gap: 12},
  sub: {marginTop: 2},
  pills: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12},
  when: {marginLeft: 'auto'},
  viewer: {flex: 1, backgroundColor: '#000000'},
  viewerClose: {position: 'absolute', right: 16, width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center'},
  thumb: {borderRadius: 14, overflow: 'hidden'},
  cover: {width: '100%', height: '100%'},
  pdf: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6},
  play: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)'},
  strip: {gap: 10, paddingVertical: 4},
  eggs: {marginTop: 18},
  facts: {flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, marginBottom: 14, rowGap: 12},
  fact: {width: '50%'},
});
