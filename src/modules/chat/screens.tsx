import React, {useMemo, useState} from 'react';
import {FlatList, RefreshControl, StyleSheet, View} from 'react-native';
import {ArrowLeft, MessageCircle, Play, SearchX, UserRound} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import {useTheme} from '@/core/theme/ThemeContext';
import type {ChatMessage, ConversationRow} from '@/domain/types';
import {useNav, useParams} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {AppText} from '@/shared/components/AppText';
import {Screen} from '@/shared/components/Screen';
import {SearchBox} from '@/shared/components/SearchBox';
import {Avatar, CardSkeletons, Empty, IconButton, Loaded, Pill, Press} from '@/shared/components/ui';
import {useData, useNow} from '@/shared/hooks/useData';
import {ago, clock} from '@/shared/utils/format';
import {ChatPanel} from './ChatPanel';

const usePreview = () => {
  const {t} = useTranslation();
  return (m?: ChatMessage) => {
    if (!m) {
      return '';
    }
    const body = m.card ? t(`chat.card.${m.card.type}`) : m.text ?? t(m.attachment?.kind === 'PDF' ? 'media.document' : m.attachment?.kind === 'VIDEO' ? 'media.video' : 'media.photo');
    return m.from === 'VET' ? t('chat.you', {text: body}) : body;
  };
};

const ChatRow: React.FC<{row: ConversationRow; now: number}> = ({row, now}) => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const nav = useNav();
  const preview = usePreview();
  return (
    <Press onPress={() => nav.navigate('Chat', {farmId: row.farm.id})} label={`${row.farm.farmerName}, ${preview(row.last)}${row.unread ? `, ${t('chat.unread', {count: row.unread})}` : ''}`} style={styles.row}>
      <Avatar name={row.farm.farmerName} size={52} />
      <View style={[styles.rowBody, {borderBottomColor: colors.border}]}>
        <View style={styles.line}>
          <AppText variant="bodyMedium" weight={row.unread ? '700' : '600'} numberOfLines={1} style={styles.flex}>
            {row.farm.farmerName}
          </AppText>
          <AppText variant="caption" color={row.unread ? 'primary' : 'textSecondary'} weight={row.unread ? '700' : '400'}>
            {row.last ? ago(row.last.at, now) : ''}
          </AppText>
        </View>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {row.farm.name}
        </AppText>
        <View style={styles.line}>
          <AppText variant="label" weight={row.unread ? '600' : '400'} color={row.unread ? 'textPrimary' : 'textSecondary'} numberOfLines={1} style={styles.flex}>
            {preview(row.last)}
          </AppText>
          {row.live ? <Pill tone="primary" label={t('chat.live')} /> : null}
          {row.unread ? (
            <View style={[styles.unread, {backgroundColor: colors.primaryPressed}]}>
              <AppText allowFontScaling={false} style={styles.unreadText}>
                {row.unread}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </Press>
  );
};

export const ChatsScreen: React.FC = () => {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const res = useData(() => vetRepository.conversations(), 'conversations');
  const [q, setQ] = useState('');
  const now = useNow(60_000);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (res.data ?? []).filter(r => !s || `${r.farm.farmerName} ${r.farm.name} ${r.farm.village}`.toLowerCase().includes(s));
  }, [res.data, q]);
  return (
    <Screen tab title={t('tabs.chats')} scroll={false}>
      <View style={styles.search}>
        <SearchBox value={q} onChange={setQ} placeholder={t('chat.search')} />
      </View>
      <Loaded of={res} skeleton={<View style={styles.pad}><CardSkeletons count={6} height={76} /></View>}>
        {all => (
          <FlatList
            data={rows}
            keyExtractor={r => r.id}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={res.refreshing} onRefresh={res.reload} colors={[colors.primary]} progressBackgroundColor={colors.surface} />}
            contentContainerStyle={styles.list}
            renderItem={({item}) => <ChatRow row={item} now={now} />}
            ListEmptyComponent={all.length ? <Empty icon={SearchX} title={t('states.noResults')} text={t('states.noResultsText')} action={t('common.clear')} onAction={() => setQ('')} /> : <Empty icon={MessageCircle} title={t('chat.none')} text={t('chat.noneText')} />}
          />
        )}
      </Loaded>
    </Screen>
  );
};

export const ChatScreen: React.FC = () => {
  const {farmId} = useParams<'Chat'>();
  const {t} = useTranslation();
  const nav = useNav();
  const now = useNow();
  const {data} = useData(() => vetRepository.chat(farmId), `head${farmId}`);
  const live = data?.live;
  return (
    <Screen
      scroll={false}
      header={
        <View style={styles.header}>
          <IconButton icon={ArrowLeft} label={t('common.back')} onPress={nav.goBack} />
          {data ? <Avatar name={data.farm.farmerName} size={40} /> : null}
          <View style={styles.flex}>
            <AppText variant="bodyMedium" weight="700" numberOfLines={1} accessibilityRole="header">
              {data?.farm.farmerName ?? ' '}
            </AppText>
            <AppText variant="caption" color="textSecondary" numberOfLines={1}>
              {data?.farm.name ?? ' '}
            </AppText>
          </View>
          {live ? (
            <Press onPress={() => nav.navigate('Room', {id: live.id})} label={t('home.return')}>
              <Pill tone="primary" icon={Play} label={clock((now - Date.parse(live.startedAt ?? '')) / 1000)} />
            </Press>
          ) : null}
          <IconButton icon={UserRound} label={t('patients.record')} onPress={() => nav.navigate('Patient', {farmId})} />
        </View>
      }>
      <ChatPanel farmId={farmId} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  pad: {paddingHorizontal: 20},
  search: {paddingHorizontal: 20, paddingBottom: 8},
  list: {paddingBottom: 16, flexGrow: 1},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 20},
  rowBody: {flex: 1, paddingVertical: 12, paddingRight: 20, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2},
  line: {flexDirection: 'row', alignItems: 'center', gap: 8},
  unread: {minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center'},
  unreadText: {color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontWeight: '700'},
  header: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingHorizontal: 8},
});
