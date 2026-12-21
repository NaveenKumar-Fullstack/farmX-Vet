import React, {useEffect, useState} from 'react';
import {BackHandler, Image, Pressable, StatusBar, StyleSheet, useWindowDimensions, Vibration, View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {cancelAnimation, Easing, FadeIn, FadeOut, SlideInDown, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Camera, CameraOff, Check, ClipboardList, FileText, type LucideIcon, MessageCircle, Mic, MicOff, Minimize2, Phone, PhoneOff, RotateCw, Signal, SwitchCamera, Video, Volume2, VolumeX, X} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {vetRepository} from '@/repositories';
import {CasePanel} from '@/modules/room/CasePanel';
import {NotesPanel} from '@/modules/room/NotesPanel';
import {useRoom} from '@/modules/room/screens';
import {navigate, navigationRef} from '@/navigation/navigationRef';
import {AppText} from '@/shared/components/AppText';
import {GradientFill} from '@/shared/components/GradientFill';
import {toast} from '@/shared/components/toast/toast';
import {Sheet} from '@/shared/components/Sheet';
import {Avatar, Button, Card, ListRow, Loaded} from '@/shared/components/ui';
import {useNow} from '@/shared/hooks/useData';
import {ring} from '@/shared/media';
import {clock} from '@/shared/utils/format';
import {type ActiveCall, useCall} from './callService';

const WHITE = '#FFFFFF';
const SOFT = 'rgba(255,255,255,0.72)';

const RoundButton: React.FC<{icon: LucideIcon; label: string; onPress: () => void; on?: boolean; bg?: string; size?: number}> = ({icon: Icon, label, onPress, on, bg, size = 58}) => (
  <View style={styles.control}>
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{selected: on}}
      style={({pressed}) => [styles.round, {width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? (on ? WHITE : 'rgba(255,255,255,0.16)'), opacity: pressed ? 0.75 : 1}]}>
      <Icon size={size * 0.42} color={on && !bg ? '#18181B' : WHITE} />
    </Pressable>
    <AppText variant="caption" maxFontSizeMultiplier={1.15} numberOfLines={1} style={styles.controlText}>
      {label}
    </AppText>
  </View>
);

/** Rings that spread from the avatar while the phone rings. */
const Ripple: React.FC<{delay: number}> = ({delay}) => {
  const p = useSharedValue(0);
  useEffect(() => {
    const id = setTimeout(() => {
      p.value = withRepeat(withTiming(1, {duration: 2400, easing: Easing.out(Easing.quad)}), -1);
    }, delay);
    return () => {
      clearTimeout(id);
      cancelAnimation(p);
    };
  }, [p, delay]);
  const style = useAnimatedStyle(() => ({opacity: (1 - p.value) * 0.45, transform: [{scale: 1 + p.value * 1.1}]}));
  return <Animated.View style={[styles.ripple, style]} />;
};

const Timer: React.FC<{from: number | null; style?: object}> = ({from, style}) => {
  const now = useNow(1000);
  return (
    <AppText variant="subtitle" style={[styles.white, style]}>
      {clock(from ? (now - from) / 1000 : 0)}
    </AppText>
  );
};

/** The vet's own picture: drag it to any place. */
const SelfView: React.FC<{camera: boolean; front: boolean}> = ({camera, front}) => {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({x: 0, y: 0});
  const pan = Gesture.Pan()
    .onStart(() => {
      start.value = {x: x.value, y: y.value};
    })
    .onUpdate(e => {
      x.value = start.value.x + e.translationX;
      y.value = start.value.y + e.translationY;
    });
  const style = useAnimatedStyle(() => ({transform: [{translateX: x.value}, {translateY: y.value}]}));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.self, style]}>
        <GradientFill id="selfView" stops={[{offset: 0, color: front ? '#475569' : '#3F6212'}, {offset: 1, color: '#0F172A'}]} />
        {camera ? <Camera size={26} color={SOFT} /> : <CameraOff size={26} color={SOFT} />}
      </Animated.View>
    </GestureDetector>
  );
};

const Precheck: React.FC<{call: ActiveCall}> = ({call}) => {
  const {t} = useTranslation();
  const {dial, close, patch} = useCall();
  const [ready, setReady] = useState(0);
  useEffect(() => {
    const ids = [1, 2, 3].map(i => setTimeout(() => setReady(i), i * 450));
    return () => ids.forEach(clearTimeout);
  }, []);
  return (
    <View style={styles.fill}>
      <View style={styles.preview}>
        <GradientFill id="precheck" radius={24} stops={[{offset: 0, color: '#334155'}, {offset: 1, color: '#0F172A'}]} />
        {call.camera ? <Camera size={44} color={SOFT} /> : <CameraOff size={44} color={SOFT} />}
        <AppText variant="caption" style={[styles.soft, styles.previewText]} align="center">
          {t('call.previewSample')}
        </AppText>
      </View>
      <View style={styles.checks}>
        {(['camera', 'mic', 'connection'] as const).map((k, i) => (
          <View key={k} style={styles.check}>
            <View style={[styles.checkDot, ready > i && styles.checkOk]}>{ready > i ? <Check size={14} color={WHITE} strokeWidth={3} /> : null}</View>
            <AppText style={styles.white}>{t(`call.check.${k}`)}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <RoundButton icon={call.camera ? Camera : CameraOff} label={t('call.camera')} on={!call.camera} onPress={() => patch({camera: !call.camera})} />
        <RoundButton icon={call.muted ? MicOff : Mic} label={t('call.mute')} on={call.muted} onPress={() => patch({muted: !call.muted})} />
        <RoundButton icon={X} label={t('common.cancel')} onPress={close} />
      </View>
      <Button title={t('call.start')} icon={Video} disabled={ready < 3} onPress={dial} style={styles.wide} testID="call-start" />
    </View>
  );
};

/** After the call: who, how long, and the two things a vet does next, on a sheet. */
const Ended: React.FC<{call: ActiveCall}> = ({call}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const insets = useSafeAreaInsets();
  const {dial, close} = useCall();
  const talked = call.outcome === 'COMPLETED';
  const canRetry = call.mode === 'VIDEO' || call.attemptsLeft > 0;
  const Mode = call.mode === 'VIDEO' ? Video : Phone;
  const go = (tab: 'notes' | 'chat') => {
    close();
    navigate('Room', {id: call.consultId, tab});
  };
  const rx = () => {
    close();
    navigate('RxBuilder', {consultId: call.consultId, farmId: call.farmId});
  };
  return (
    <View style={[styles.ended, {marginTop: -(insets.top + 12), marginBottom: -(insets.bottom + 18)}]}>
      {call.mode === 'VIDEO' && talked ? (
        <>
          <Image source={require('@/assets/backyard.jpg')} style={styles.remote} blurRadius={22} />
          <GradientFill id="endShade" stops={[{offset: 0, color: '#120A07', opacity: 0.72}, {offset: 1, color: '#120A07', opacity: 0.9}]} />
        </>
      ) : (
        <GradientFill id="endBg" stops={[{offset: 0, color: '#4A1A0A'}, {offset: 0.55, color: '#1F110C'}, {offset: 1, color: '#0D0D0F'}]} />
      )}
      <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('common.close')} style={[styles.topBtn, styles.endClose, {top: insets.top + 12}]}>
        <X size={22} color={WHITE} />
      </Pressable>

      <Animated.View entering={FadeIn.duration(350)} style={[styles.fill, styles.middle, {paddingTop: insets.top + 20}]}>
        <View style={styles.endHalo}>
          <View style={styles.endRing}>
            <Avatar name={call.farmerName} size={104} />
          </View>
          <View style={[styles.endBadge, talked ? null : styles.endMissed]}>
            <Mode size={17} color={WHITE} strokeWidth={2.4} />
          </View>
        </View>
        <AppText variant="heading" style={[styles.white, styles.endName]} align="center" numberOfLines={1}>
          {call.farmerName}
        </AppText>
        <AppText variant="label" weight="400" style={styles.soft} align="center" numberOfLines={1}>
          {call.farmName}
        </AppText>
        {talked ? (
          <>
            <AppText maxFontSizeMultiplier={1.1} style={styles.endTime} accessibilityLabel={t('call.lasted', {time: clock(call.seconds)})}>
              {clock(call.seconds)}
            </AppText>
            <AppText variant="label" style={styles.soft} align="center">
              {t(call.mode === 'VIDEO' ? 'call.endedVideo' : 'call.endedVoice')}
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="title" style={[styles.white, styles.endWhy]} align="center">
              {t(`call.outcome.${call.outcome ?? 'FAILED'}`)}
            </AppText>
            <AppText variant="label" weight="400" style={[styles.soft, styles.endHint]} align="center">
              {call.mode === 'VIDEO' ? t('call.tryAgainText') : canRetry ? t('call.attemptsLeft', {count: call.attemptsLeft}) : t('call.noAttempts')}
            </AppText>
          </>
        )}
      </Animated.View>

      <Animated.View entering={SlideInDown.duration(380).easing(Easing.out(Easing.cubic))} style={[styles.endSheet, {backgroundColor: colors.background, paddingBottom: insets.bottom + 16}]}>
        <AppText variant="subtitle" weight="700" style={styles.endTitle}>
          {t('call.next')}
        </AppText>
        <Card style={styles.endCard}>
          {talked ? (
            <>
              <ListRow icon={ClipboardList} tone="primary" title={t('call.writeNotes')} subtitle={t('call.writeNotesText')} onPress={() => go('notes')} />
              <ListRow icon={FileText} tone="info" title={t('call.writeRx')} subtitle={t('call.writeRxText')} onPress={rx} divider />
              <ListRow icon={MessageCircle} tone="success" title={t('call.backToChat')} subtitle={t('call.backToChatText')} onPress={() => go('chat')} divider />
            </>
          ) : (
            <>
              {canRetry ? <ListRow icon={RotateCw} tone="success" title={t('call.again')} subtitle={t('call.againText')} onPress={dial} /> : null}
              <ListRow icon={MessageCircle} tone="primary" title={t('call.continueChat')} subtitle={t('call.continueChatText')} onPress={() => go('chat')} divider={canRetry} />
            </>
          )}
        </Card>
        <Button title={t('common.done')} kind={talked ? 'primary' : 'outline'} onPress={close} />
      </Animated.View>
    </View>
  );
};

/** Case or notes beside the call, without leaving it. */
const OverCall: React.FC<{consultId: string; panel: 'case' | 'notes'}> = ({consultId, panel}) => {
  const res = useRoom(consultId);
  const [followUp, setFollowUp] = useState(false);
  return <Loaded of={res}>{d => (panel === 'case' ? <CasePanel w={d.w} meds={d.meds} /> : <NotesPanel row={d.w} addFollowUp={followUp} setAddFollowUp={setFollowUp} />)}</Loaded>;
};

const FullCall: React.FC<{call: ActiveCall}> = ({call}) => {
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const {end, patch, accept, close, open} = useCall();
  const [controls, setControls] = useState(true);
  const [touched, setTouched] = useState(0);
  const [panel, setPanel] = useState<'case' | 'notes' | null>(null);
  const video = call.mode === 'VIDEO';
  const talking = call.phase === 'connected' || call.phase === 'reconnecting';
  const weak = call.phase === 'reconnecting';

  // Video controls step aside after a few seconds; a tap brings them back.
  useEffect(() => {
    if (!video || !talking || weak) {
      setControls(true);
      return;
    }
    const id = setTimeout(() => setControls(false), 5000);
    return () => clearTimeout(id);
  }, [video, talking, weak, touched]);

  const snap = async () => {
    try {
      await vetRepository.addCaseFile(call.consultId, {kind: 'IMAGE', name: t('call.snapName'), sample: 'birds'});
      toast.success(t('call.snapSaved'));
    } catch {
      toast.error(t('errors.SERVER'));
    }
  };
  const openChat = () => {
    patch({minimized: true});
    navigate('Room', {id: call.consultId, tab: 'chat'});
  };
  // A link inside the panel opened another screen: let the vet see it.
  useEffect(() => (panel ? navigationRef.addListener('state', () => patch({minimized: true})) : undefined), [panel, patch]);
  const instead = (mode: 'VOICE' | null) => {
    const who = {consultId: call.consultId, farmId: call.farmId, farmerName: call.farmerName, farmName: call.farmName, attemptsLeft: call.attemptsLeft};
    end();
    close();
    if (mode) {
      open(who, mode);
    } else {
      navigate('Room', {id: call.consultId, tab: 'chat'});
    }
  };

  return (
    <View style={[StyleSheet.absoluteFill, styles.full, {paddingTop: insets.top + 12, paddingBottom: insets.bottom + 18}]} accessibilityViewIsModal>
      <StatusBar barStyle="light-content" />
      {video && talking ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel={t('call.showControls')}
          onPress={() => {
            setControls(c => !c);
            setTouched(x => x + 1);
          }}>
          <Image source={require('@/assets/backyard.jpg')} style={styles.remote} blurRadius={weak ? 14 : 0} />
          {controls ? (
            <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={StyleSheet.absoluteFill} pointerEvents="none">
              <GradientFill
                id="callShade"
                stops={[
                  {offset: 0, color: '#000000', opacity: 0.6},
                  {offset: 0.22, color: '#000000', opacity: 0.15},
                  {offset: 0.58, color: '#000000', opacity: 0.15},
                  {offset: 0.78, color: '#000000', opacity: 0.72},
                  {offset: 1, color: '#000000', opacity: 0.88},
                ]}
              />
            </Animated.View>
          ) : null}
        </Pressable>
      ) : (
        <GradientFill id="callBg" stops={[{offset: 0, color: '#3B1509'}, {offset: 0.5, color: '#1C1210'}, {offset: 1, color: '#0D0D0F'}]} />
      )}

      {call.phase === 'precheck' ? (
        <Precheck call={call} />
      ) : call.phase === 'ended' ? (
        <Ended call={call} />
      ) : (
        <>
          {controls ? (
            <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={styles.top} pointerEvents="box-none">
              <Pressable onPress={() => patch({minimized: true})} accessibilityRole="button" accessibilityLabel={t('call.minimize')} style={styles.topBtn}>
                <Minimize2 size={20} color={WHITE} />
              </Pressable>
              <View style={styles.topText}>
                {video && talking ? (
                  <>
                    <AppText variant="subtitle" weight="700" numberOfLines={1} style={styles.white}>
                      {call.farmerName}
                    </AppText>
                    <Timer from={call.connectedAt} style={styles.smallTimer} />
                  </>
                ) : null}
              </View>
              <View style={styles.topBtn}>
                <Signal size={20} color={weak ? '#FBBF24' : '#4ADE80'} />
              </View>
            </Animated.View>
          ) : null}

          {weak ? (
            <View style={styles.weak} accessibilityRole="alert">
              <AppText variant="label" style={styles.white}>
                {t('call.weak')}
              </AppText>
              <View style={styles.weakRow}>
                {video ? <Button small kind="soft" title={t('call.voiceInstead')} onPress={() => instead('VOICE')} style={styles.weakBtn} /> : null}
                <Button small kind="outline" title={t('call.chatInstead')} onPress={() => instead(null)} style={styles.weakBtn} />
              </View>
            </View>
          ) : null}

          {video && talking ? (
            <View style={styles.fill} pointerEvents="box-none">
              <SelfView camera={call.camera} front={call.front} />
            </View>
          ) : (
            <View style={[styles.fill, styles.middle]}>
              <View style={styles.avatarWrap}>
                {talking ? null : (
                  <>
                    <Ripple delay={0} />
                    <Ripple delay={1200} />
                  </>
                )}
                <Avatar name={call.farmerName} size={112} />
              </View>
              <AppText variant="heading" style={[styles.white, styles.name]} align="center">
                {call.farmerName}
              </AppText>
              <AppText style={styles.soft} align="center">
                {call.farmName}
              </AppText>
              {talking ? (
                <Timer from={call.connectedAt} style={styles.bigTimer} />
              ) : (
                <AppText variant="subtitle" style={[styles.white, styles.status]} align="center" accessibilityLiveRegion="polite">
                  {call.phase === 'incoming' ? t(`call.incoming.${call.mode}`) : call.direction === 'in' ? t('call.connecting') : t('call.ringing')}
                </AppText>
              )}
              {!video ? (
                <AppText variant="caption" style={[styles.soft, styles.private]} align="center">
                  {t('call.private')}
                </AppText>
              ) : null}
            </View>
          )}

          {call.phase === 'incoming' ? (
            <View style={styles.answer}>
              <RoundButton icon={PhoneOff} label={t('call.decline')} bg="#DC2626" size={70} onPress={close} />
              <RoundButton icon={video ? Video : Phone} label={t('call.accept')} bg="#16A34A" size={70} onPress={accept} />
            </View>
          ) : controls ? (
            <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={styles.controls}>
              {talking ? (
                <View style={styles.row}>
                  {video ? <RoundButton icon={Camera} label={t('call.snap')} size={50} onPress={snap} /> : null}
                  <RoundButton icon={FileText} label={t('call.case')} size={50} onPress={() => setPanel('case')} />
                  <RoundButton icon={ClipboardList} label={t('call.notes')} size={50} onPress={() => setPanel('notes')} />
                  <RoundButton icon={MessageCircle} label={t('call.chat')} size={50} onPress={openChat} />
                </View>
              ) : null}
              <View style={styles.row}>
                <RoundButton icon={call.muted ? MicOff : Mic} label={t('call.mute')} on={call.muted} onPress={() => patch({muted: !call.muted})} />
                {video ? <RoundButton icon={call.camera ? Camera : CameraOff} label={t('call.camera')} on={!call.camera} onPress={() => patch({camera: !call.camera})} /> : null}
                {video ? <RoundButton icon={SwitchCamera} label={t('call.flip')} onPress={() => patch({front: !call.front})} /> : null}
                <RoundButton icon={call.speaker ? Volume2 : VolumeX} label={t('call.speaker')} on={call.speaker} onPress={() => patch({speaker: !call.speaker})} />
                <RoundButton
                  icon={PhoneOff}
                  label={t('call.end')}
                  bg="#DC2626"
                  onPress={() => {
                    Vibration.vibrate(20);
                    end();
                  }}
                />
              </View>
            </Animated.View>
          ) : null}
        </>
      )}
      <Sheet open={!!panel && talking} onClose={() => setPanel(null)} title={t(panel === 'notes' ? 'call.notes' : 'call.case')}>
        {panel ? <OverCall consultId={call.consultId} panel={panel} /> : null}
      </Sheet>
    </View>
  );
};

/** The call as a small window over the app: drag it, tap it to return. */
const FloatingCall: React.FC<{call: ActiveCall}> = ({call}) => {
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions();
  const patch = useCall(s => s.patch);
  const end = useCall(s => s.end);
  const x = useSharedValue(width - 132);
  const y = useSharedValue(insets.top + 124);
  const start = useSharedValue({x: 0, y: 0});
  const pan = Gesture.Pan()
    .onStart(() => {
      start.value = {x: x.value, y: y.value};
    })
    .onUpdate(e => {
      x.value = start.value.x + e.translationX;
      y.value = Math.max(insets.top, Math.min(height - 220, start.value.y + e.translationY));
    })
    .onEnd(() => {
      x.value = withSpring(x.value + 60 < width / 2 ? 12 : width - 132, {damping: 18});
    });
  const style = useAnimatedStyle(() => ({transform: [{translateX: x.value}, {translateY: y.value}]}));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.float, style]}>
        <Pressable onPress={() => patch({minimized: false})} accessibilityRole="button" accessibilityLabel={t('call.return')} style={styles.floatBody}>
          {call.mode === 'VIDEO' ? <Image source={require('@/assets/backyard.jpg')} style={styles.remote} /> : <GradientFill id="floatCall" stops={[{offset: 0, color: '#15803D'}, {offset: 1, color: '#14532D'}]} />}
          <View style={styles.remoteShade} />
          <View style={styles.floatText}>
            <AppText variant="caption" weight="700" numberOfLines={1} style={styles.white}>
              {call.farmerName}
            </AppText>
            <Timer from={call.connectedAt} style={styles.smallTimer} />
          </View>
        </Pressable>
        <Pressable onPress={end} accessibilityRole="button" accessibilityLabel={t('call.end')} style={styles.floatEnd}>
          <PhoneOff size={18} color={WHITE} />
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
};

export const CallHost: React.FC = () => {
  const call = useCall(s => s.call);
  const patch = useCall(s => s.patch);
  const close = useCall(s => s.close);
  const phase = call?.phase;
  const full = !!call && !call.minimized;

  useEffect(() => {
    if (phase !== 'incoming') {
      return;
    }
    Vibration.vibrate([0, 700, 900], true);
    ring.play('call');
    return () => {
      Vibration.cancel();
      ring.stop();
    };
  }, [phase]);

  useEffect(() => {
    if (!full) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'ended' || phase === 'precheck') {
        close();
      } else if (phase !== 'incoming') {
        patch({minimized: true});
      }
      return true;
    });
    return () => sub.remove();
  }, [full, phase, close, patch]);

  if (!call) {
    return null;
  }
  return call.minimized ? <FloatingCall call={call} /> : <FullCall call={call} />;
};

const styles = StyleSheet.create({
  full: {backgroundColor: '#0D0D0F', paddingHorizontal: 18, zIndex: 50, elevation: 50},
  fill: {flex: 1},
  middle: {alignItems: 'center', justifyContent: 'center'},
  white: {color: WHITE},
  soft: {color: SOFT},
  remote: {position: 'absolute', top: 0, left: 0, width: '100%', height: '100%'},
  remoteShade: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.32)'},
  top: {flexDirection: 'row', alignItems: 'center'},
  topBtn: {width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)'},
  topText: {flex: 1, alignItems: 'center', paddingHorizontal: 10},
  smallTimer: {fontSize: 13, lineHeight: 18},
  weak: {backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 16, padding: 14, marginTop: 12, gap: 10},
  weakRow: {flexDirection: 'row', gap: 10, flexWrap: 'wrap'},
  weakBtn: {paddingHorizontal: 14},
  avatarWrap: {width: 130, height: 130, alignItems: 'center', justifyContent: 'center'},
  ripple: {position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: '#FF5A1F'},
  name: {marginTop: 26},
  status: {marginTop: 22},
  bigTimer: {fontSize: 30, lineHeight: 40, marginTop: 20, textAlign: 'center'},
  private: {marginTop: 14, maxWidth: 280},
  controls: {gap: 18},
  row: {flexDirection: 'row', justifyContent: 'space-evenly'},
  control: {alignItems: 'center', minWidth: 60, maxWidth: 84},
  round: {alignItems: 'center', justifyContent: 'center'},
  controlText: {color: WHITE, marginTop: 6},
  answer: {flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 20},
  self: {position: 'absolute', right: 0, top: 16, width: 104, height: 148, borderRadius: 18, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center'},
  preview: {flex: 1, marginVertical: 20, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center'},
  previewText: {marginTop: 12, paddingHorizontal: 30},
  checks: {gap: 12, marginBottom: 22},
  check: {flexDirection: 'row', alignItems: 'center', gap: 12},
  checkDot: {width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center'},
  checkOk: {backgroundColor: '#16A34A', borderColor: '#16A34A'},
  wide: {marginTop: 22},
  ended: {flex: 1, marginHorizontal: -18, overflow: 'hidden'},
  endClose: {position: 'absolute', right: 18, zIndex: 2, backgroundColor: 'rgba(255,255,255,0.14)'},
  endHalo: {width: 152, height: 152, borderRadius: 76, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center'},
  endRing: {width: 124, height: 124, borderRadius: 62, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center'},
  endBadge: {position: 'absolute', right: 16, bottom: 16, width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: '#1F110C', backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center'},
  endMissed: {backgroundColor: '#DC2626'},
  endName: {marginTop: 14, alignSelf: 'stretch', paddingHorizontal: 24},
  endTime: {color: WHITE, fontSize: 46, lineHeight: 56, fontWeight: '300', fontVariant: ['tabular-nums'], marginTop: 18},
  endWhy: {marginTop: 22},
  endHint: {marginTop: 4, maxWidth: 300},
  endSheet: {borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 18, paddingTop: 20},
  endTitle: {marginBottom: 12, marginLeft: 4},
  endCard: {paddingVertical: 4, marginBottom: 16},
  float: {position: 'absolute', left: 0, top: 0, width: 120, height: 150, borderRadius: 18, overflow: 'hidden', zIndex: 40, elevation: 20, backgroundColor: '#000'},
  floatBody: {flex: 1, justifyContent: 'flex-end'},
  floatText: {padding: 10},
  floatEnd: {height: 40, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center'},
});
