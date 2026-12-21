import React, {useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, Image, Pressable, StyleSheet, TextInput, Vibration, View} from 'react-native';
import Animated, {cancelAnimation, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AlertCircle, CalendarCheck, Camera, Check, CheckCheck, ChevronRight, Clock, FileText, FlaskConical, Image as ImageIcon, Lock, type LucideIcon, MessageSquareText, Paperclip, Phone, Play, RotateCw, SendHorizontal, Video} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import {startOfDay} from '@/domain/analytics';
import type {Attachment, CardType, ChatMessage, QuickReply} from '@/domain/types';
import {useNav} from '@/navigation/navigationRef';
import {type ChatView, vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {PhotoViewer, sourceOf} from '@/shared/components/clinical';
import {useKeyboardOpen} from '@/shared/components/Screen';
import {Sheet} from '@/shared/components/Sheet';
import {toast} from '@/shared/components/toast/toast';
import {Button, CardSkeletons, Empty, IconButton, ListRow, Loaded, Press, Segmented, useTone} from '@/shared/components/ui';
import {useData} from '@/shared/hooks/useData';
import {pickMedia} from '@/shared/media';
import {clock, day, time} from '@/shared/utils/format';

const PAGE = 20;

const CARD: Record<CardType, LucideIcon> = {RX_ISSUED: FileText, CALL_ENDED: Phone, LAB_UPDATE: FlaskConical, CONSULT_BOOKED: CalendarCheck};

const SystemCard: React.FC<{m: ChatMessage}> = ({m}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const tone = useTone()('primary');
  const nav = useNav();
  const c = m.card;
  if (!c) {
    return null;
  }
  const Icon = c.type === 'CALL_ENDED' && c.mode === 'VIDEO' ? Video : CARD[c.type];
  const go = () => {
    if (!c.refId) {
      return;
    }
    if (c.type === 'RX_ISSUED') {
      nav.navigate('RxDetail', {id: c.refId});
    } else if (c.type === 'LAB_UPDATE') {
      nav.navigate('LabDetail', {id: c.refId});
    } else {
      nav.navigate('Appointment', {id: c.refId});
    }
  };
  const title = t(`chat.card.${c.type}`);
  const sub = c.type === 'CALL_ENDED' ? clock(c.seconds ?? 0) : c.no ?? '';
  return (
    <Press onPress={go} label={`${title} ${sub}`} style={[styles.card, {backgroundColor: colors.surface, borderColor: colors.border}]}>
      <View style={[styles.cardIcon, {backgroundColor: tone.bg}]}>
        <Icon size={17} color={tone.fg} />
      </View>
      <View style={styles.shrink}>
        <AppText variant="label" weight="600">
          {title}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {sub} · {time(m.at)}
        </AppText>
      </View>
      <ChevronRight size={17} color={colors.textTertiary} />
    </Press>
  );
};

const STATE_ICON = {sending: Clock, waiting: Clock, failed: AlertCircle} as const;

const Bubble: React.FC<{m: ChatMessage; read: boolean; onPhoto: (a: Attachment) => void; onRetry: () => void}> = ({m, read, onPhoto, onRetry}) => {
  const {t} = useTranslation();
  const {colors, isDarkMode} = useTheme();
  const red = useTone()('error').fg;
  const mine = m.from === 'VET';
  const bg = mine ? (isDarkMode ? '#5A1E0C' : '#FFE8DF') : colors.surface;
  const state = m.state ?? 'sent';
  const StateIcon = state === 'sent' ? (read ? CheckCheck : Check) : STATE_ICON[state];
  const stateText = t(`chat.state.${state === 'sent' && read ? 'read' : state}`);
  const a = m.attachment;
  return (
    <View style={[styles.bubbleRow, mine && styles.mine]}>
      <Pressable
        disabled={state !== 'failed'}
        onPress={onRetry}
        accessibilityLabel={state === 'failed' ? t('chat.tapRetry') : undefined}
        style={[styles.bubble, mine ? styles.tailMine : styles.tail, {backgroundColor: bg, borderColor: mine ? 'transparent' : colors.border}]}>
        {a ? (
          a.kind === 'PDF' ? (
            <View style={styles.pdf}>
              <FileText size={24} color={red} />
              <AppText variant="label" style={styles.shrink} numberOfLines={2}>
                {a.name}
              </AppText>
            </View>
          ) : (
            <Pressable onPress={() => (a.kind === 'IMAGE' ? onPhoto(a) : toast.info(t('room.fileLater')))} accessibilityRole="imagebutton" accessibilityLabel={t(a.kind === 'VIDEO' ? 'media.video' : 'media.photo')}>
              <Image source={sourceOf(a)} style={styles.photo} />
              {a.kind === 'VIDEO' ? (
                <View style={styles.play}>
                  <Play size={26} color="#FFFFFF" fill="#FFFFFF" />
                </View>
              ) : null}
            </Pressable>
          )
        ) : null}
        {m.text ? <AppText style={a ? styles.caption : undefined}>{m.text}</AppText> : null}
        <View style={styles.meta}>
          <AppText variant="caption" color="textSecondary" maxFontSizeMultiplier={1.2} style={styles.metaText}>
            {time(m.at)}
          </AppText>
          {mine ? (
            <View accessible accessibilityLabel={stateText} style={styles.state}>
              {state === 'sent' ? null : (
                <AppText variant="caption" maxFontSizeMultiplier={1.2} style={[styles.metaText, {color: state === 'failed' ? red : colors.textSecondary}]}>
                  {stateText}
                </AppText>
              )}
              <StateIcon size={14} color={state === 'failed' ? red : read && state === 'sent' ? (isDarkMode ? '#60A5FA' : '#2563EB') : colors.textSecondary} />
              {state === 'failed' ? <RotateCw size={13} color={red} /> : null}
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
};

const TypingDot: React.FC<{delay: number}> = ({delay}) => {
  const {colors} = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withSequence(withTiming(1, {duration: 320}), withTiming(0, {duration: 320}), withTiming(0, {duration: 300})), -1));
    return () => cancelAnimation(p);
  }, [p, delay]);
  const style = useAnimatedStyle(() => ({opacity: 0.35 + p.value * 0.65, transform: [{translateY: -p.value * 4}]}));
  return <Animated.View style={[styles.typingDot, {backgroundColor: colors.textSecondary}, style]} />;
};

const QuickSheet: React.FC<{open: boolean; onClose: () => void; onPick: (text: string) => void}> = ({open, onClose, onPick}) => {
  const {t, i18n} = useTranslation();
  const nav = useNav();
  const res = useData(() => vetRepository.quickReplies(), 'quick');
  const [lang, setLang] = useState<'en' | 'hi'>(i18n.language === 'hi' ? 'hi' : 'en');
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('quick.title')}
      footer={
        <Button
          title={t('quick.edit')}
          kind="outline"
          small
          onPress={() => {
            onClose();
            nav.navigate('QuickReplies');
          }}
        />
      }>
      <Segmented value={lang} onChange={setLang} options={[{value: 'en', label: 'English'}, {value: 'hi', label: 'हिन्दी'}]} style={styles.langs} />
      <Loaded of={res}>{(list: QuickReply[]) => list.map((q, i) => <ListRow key={q.id} title={q[lang] || q.en || q.hi} divider={i > 0} onPress={() => onPick(q[lang] || q.en || q.hi)} />)}</Loaded>
    </Sheet>
  );
};

const AttachSheet: React.FC<{open: boolean; onClose: () => void; onFiles: (f: Omit<Attachment, 'id'>[]) => void}> = ({open, onClose, onFiles}) => {
  const {t} = useTranslation();
  // The picker opens after the sheet is gone; two system windows at once can close each other.
  const pick = (from: 'camera' | 'gallery') => {
    onClose();
    setTimeout(async () => {
      const files = await pickMedia(from, {multiple: true});
      if (files.length) {
        onFiles(files);
      }
    }, 260);
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('media.attach')}>
      <ListRow icon={Camera} tone="primary" title={t('media.camera')} onPress={() => pick('camera')} />
      <ListRow icon={ImageIcon} tone="info" title={t('media.gallery')} subtitle={t('media.galleryText')} onPress={() => pick('gallery')} divider />
      <ListRow
        icon={FileText}
        tone="error"
        title={t('media.document')}
        subtitle={t('media.documentText')}
        onPress={() => {
          onClose();
          onFiles([{kind: 'PDF', name: 'vaccination-plan.pdf'}]);
        }}
        divider
      />
    </Sheet>
  );
};

const PreviewSheet: React.FC<{files: Omit<Attachment, 'id'>[]; onClose: () => void; onSend: (caption: string) => void}> = ({files, onClose, onSend}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const [text, setText] = useState('');
  const shown = useRef(files);
  if (files.length) {
    shown.current = files;
  }
  return (
    <Sheet
      open={files.length > 0}
      onClose={onClose}
      title={t('chat.preview', {count: shown.current.length})}
      footer={
        <Button
          title={t('common.send')}
          icon={SendHorizontal}
          onPress={() => {
            onSend(text.trim());
            setText('');
          }}
        />
      }>
      {shown.current.map((f, i) =>
        f.kind === 'PDF' ? (
          <ListRow key={i} icon={FileText} tone="error" title={f.name} />
        ) : (
          <View key={i}>
            <Image source={sourceOf(f)} style={styles.preview} resizeMode="cover" />
            {f.kind === 'VIDEO' ? (
              <View style={styles.play}>
                <Play size={34} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            ) : null}
          </View>
        ),
      )}
      <TextInput value={text} onChangeText={setText} placeholder={t('chat.caption')} accessibilityLabel={t('chat.caption')} placeholderTextColor={colors.textTertiary} style={[styles.captionInput, {color: colors.textPrimary, backgroundColor: colors.inputBackground, borderColor: colors.border}]} />
    </Sheet>
  );
};

type Row = {type: 'day'; key: string; at: number} | {type: 'message'; key: string; m: ChatMessage};

const Conversation: React.FC<{farmId: string; view: ChatView; footerInset: boolean}> = ({farmId, view, footerInset}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const insets = useSafeAreaInsets();
  const [limit, setLimit] = useState(PAGE);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<Attachment | null>(null);
  const [quick, setQuick] = useState(false);
  const [attach, setAttach] = useState(false);
  const [files, setFiles] = useState<Omit<Attachment, 'id'>[]>([]);
  const {conversation: c, open} = view;

  const last = c.messages[c.messages.length - 1]?.seq ?? 0;
  useEffect(() => {
    vetRepository.markRead(farmId);
  }, [farmId, last]);

  // Newest first, because the list is upside down.
  const rows = useMemo((): Row[] => {
    const out: Row[] = [];
    const shown = c.messages.slice(-limit);
    shown.forEach((m, i) => {
      const d = startOfDay(m.at);
      if (i === 0 || startOfDay(shown[i - 1].at) !== d) {
        out.push({type: 'day', key: `d${d}`, at: d});
      }
      out.push({type: 'message', key: m.id, m});
    });
    return out.reverse();
  }, [c.messages, limit]);

  const send = async (m: {text?: string; attachment?: Omit<Attachment, 'id'>}) => {
    try {
      await vetRepository.send(farmId, m);
      Vibration.vibrate(10);
    } catch {
      toast.error(t('errors.DM_WINDOW_CLOSED'));
    }
  };
  const typing = useKeyboardOpen();
  const bottom = footerInset && !typing ? insets.bottom : 0;
  return (
    <View style={styles.flex}>
      <FlatList
        inverted
        data={rows}
        keyExtractor={r => r.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.messages}
        onEndReachedThreshold={0.3}
        onEndReached={() => limit < c.messages.length && setLimit(limit + PAGE)}
        ListHeaderComponent={
          c.farmerTyping ? (
            <View style={[styles.bubble, styles.tail, styles.typing, {backgroundColor: colors.surface, borderColor: colors.border}]} accessibilityLabel={t('chat.typing')} accessible>
              {[0, 160, 320].map(d => (
                <TypingDot key={d} delay={d} />
              ))}
            </View>
          ) : null
        }
        renderItem={({item: r}) =>
          r.type === 'day' ? (
            <View style={[styles.dayPill, {backgroundColor: colors.surfaceMuted}]}>
              <AppText variant="caption" color="textSecondary" weight="600">
                {day(r.at)}
              </AppText>
            </View>
          ) : r.m.from === 'SYSTEM' ? (
            <SystemCard m={r.m} />
          ) : (
            <Bubble m={r.m} read={c.farmerReadSeq >= r.m.seq} onPhoto={setPhoto} onRetry={() => vetRepository.retry(farmId, r.m.id)} />
          )
        }
      />
      {!c.messages.length ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Empty icon={MessageSquareText} title={t('chat.empty')} text={t('chat.emptyText')} />
        </View>
      ) : null}
      {open ? (
        <Animated.View entering={FadeInDown.duration(200)} style={[styles.composer, {borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: 8 + bottom}]}>
          <IconButton icon={Paperclip} label={t('media.attach')} color={colors.textSecondary} onPress={() => setAttach(true)} />
          <View style={[styles.inputBox, {backgroundColor: colors.surface, borderColor: colors.border}]}>
            <TextInput
              testID="composer"
              value={text}
              onChangeText={setText}
              placeholder={t('chat.placeholder')}
              accessibilityLabel={t('chat.placeholder')}
              placeholderTextColor={colors.textTertiary}
              multiline
              maxFontSizeMultiplier={1.3}
              style={[styles.input, {color: colors.textPrimary}]}
            />
            <IconButton icon={MessageSquareText} size={40} label={t('quick.title')} color={colors.textSecondary} onPress={() => setQuick(true)} />
          </View>
          <IconButton
            icon={SendHorizontal}
            label={t('common.send')}
            bg={text.trim() ? colors.primary : colors.surfaceMuted}
            color={text.trim() ? '#FFFFFF' : colors.textTertiary}
            size={46}
            disabled={!text.trim()}
            onPress={() => {
              send({text: text.trim()});
              setText('');
            }}
          />
        </Animated.View>
      ) : (
        <View style={[styles.closed, {backgroundColor: colors.surfaceMuted, paddingBottom: 14 + bottom}]}>
          <Lock size={17} color={colors.textSecondary} />
          <AppText variant="label" weight="400" color="textSecondary" style={styles.flex}>
            {t('chat.closed')}
          </AppText>
        </View>
      )}
      <PhotoViewer photo={photo} onClose={() => setPhoto(null)} />
      <AttachSheet open={attach} onClose={() => setAttach(false)} onFiles={setFiles} />
      <QuickSheet
        open={quick}
        onClose={() => setQuick(false)}
        onPick={line => {
          setText(text ? `${text.trimEnd()} ${line}` : line);
          setQuick(false);
        }}
      />
      <PreviewSheet
        files={files}
        onClose={() => setFiles([])}
        onSend={async caption => {
          const list = files;
          setFiles([]);
          for (const [i, attachment] of list.entries()) {
            await send({attachment, text: i === list.length - 1 && caption ? caption : undefined});
          }
        }}
      />
    </View>
  );
};

/** Messages with one farmer; the same panel sits in the consultation room and in the chat tab. */
export const ChatPanel: React.FC<{farmId: string; footerInset?: boolean}> = ({farmId, footerInset = true}) => {
  const res = useData(() => vetRepository.chat(farmId), farmId);
  return (
    <Loaded of={res} skeleton={<View style={styles.loading}><CardSkeletons count={5} height={64} /></View>}>
      {view => <Conversation key={farmId} farmId={farmId} view={view} footerInset={footerInset} />}
    </Loaded>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  shrink: {flexShrink: 1},
  loading: {padding: 20},
  messages: {paddingHorizontal: 14, paddingVertical: 12},
  bubbleRow: {flexDirection: 'row', marginVertical: 3},
  mine: {justifyContent: 'flex-end'},
  bubble: {maxWidth: '82%', borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 13, paddingTop: 9, paddingBottom: 6},
  tail: {borderBottomLeftRadius: 5},
  tailMine: {borderBottomRightRadius: 5},
  photo: {width: 210, height: 156, borderRadius: 12, marginHorizontal: -5, marginTop: -2},
  caption: {marginTop: 6},
  play: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center'},
  pdf: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6},
  meta: {flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginTop: 3},
  metaText: {fontSize: 11, lineHeight: 15},
  state: {flexDirection: 'row', alignItems: 'center', gap: 3},
  typing: {flexDirection: 'row', gap: 5, alignSelf: 'flex-start', paddingVertical: 14, marginTop: 4},
  typingDot: {width: 7, height: 7, borderRadius: 4},
  dayPill: {alignSelf: 'center', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginVertical: 10},
  card: {flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', maxWidth: '90%', borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginVertical: 6},
  cardIcon: {width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center'},
  composer: {flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingHorizontal: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth},
  inputBox: {flex: 1, flexDirection: 'row', alignItems: 'flex-end', borderWidth: 1, borderRadius: 23, paddingLeft: 14, paddingRight: 3},
  input: {flex: 1, maxHeight: 120, minHeight: 44, fontSize: 15.5, paddingVertical: 10},
  closed: {flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 20, paddingTop: 14},
  langs: {marginBottom: 6},
  preview: {width: '100%', height: 220, borderRadius: 16, marginBottom: 10},
  captionInput: {borderWidth: 1, borderRadius: 14, minHeight: 50, paddingHorizontal: 14, fontSize: 15.5, marginTop: 4},
});
