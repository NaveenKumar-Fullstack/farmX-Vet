import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {DarkTheme, DefaultTheme, type InitialState, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {IS_MOCK} from '@/core/config/features';
import {useTheme} from '@/core/theme/ThemeContext';
import {ApplicationStatusScreen} from '@/modules/auth/ApplicationStatusScreen';
import {ApplyScreen} from '@/modules/auth/ApplyScreen';
import {IntroScreen} from '@/modules/auth/IntroScreen';
import {LanguageScreen} from '@/modules/auth/LanguageScreen';
import {LockHost, LockSetupScreen} from '@/modules/auth/lockScreens';
import {SignInScreen} from '@/modules/auth/SignInScreen';
import {CallHost} from '@/modules/calls/CallHost';
import {useCall} from '@/modules/calls/callService';
import {ChatScreen, ChatsScreen} from '@/modules/chat/screens';
import {DemoScreen} from '@/modules/demo/DemoScreen';
import {HomeScreen} from '@/modules/home/HomeScreen';
import {IncomingRequest, QueueScreen} from '@/modules/home/queue';
import {AnalyticsScreen, EarningsScreen, HistoryScreen, ReviewsScreen} from '@/modules/insights/screens';
import {LabDetailScreen, LabListScreen, LabRequestScreen} from '@/modules/labs/screens';
import {PatientScreen, PatientsScreen} from '@/modules/patients/screens';
import {EditProfileScreen, FarmerViewScreen, HelpScreen, NoticesScreen, ProfileScreen, QuickRepliesScreen, SettingsScreen} from '@/modules/profile/screens';
import {ConsultDoneScreen, RoomScreen, SummaryScreen} from '@/modules/room/screens';
import {BuilderScreen} from '@/modules/rx/BuilderScreen';
import {OutcomeScreen, OutsideListScreen, OutsideReviewScreen, RxDetailScreen, RxListScreen} from '@/modules/rx/screens';
import {AppointmentScreen} from '@/modules/schedule/AppointmentScreen';
import {AvailabilityScreen} from '@/modules/schedule/AvailabilityScreen';
import {ScheduleScreen} from '@/modules/schedule/ScheduleScreen';
import {CaseReportScreen, CaseReportsScreen, CaseRequestScreen, FeedLabScreen, VaccinationScreen, VaccineScheduleScreen} from '@/modules/vetlab/screens';
import {vetRepository} from '@/repositories';
import {tick} from '@/repositories/demo';
import {useSession} from '@/store/sessionStore';
import {createSwipeTabNavigator} from './components/SwipeTabNavigator';
import {navigationRef, type RootParams} from './navigationRef';

const Stack = createNativeStackNavigator<RootParams>();
const Tabs = createSwipeTabNavigator();

const Main: React.FC = () => (
  <Tabs.Navigator initialRouteName="Home" backBehavior="firstRoute">
    <Tabs.Screen name="Home" component={HomeScreen} />
    <Tabs.Screen name="Schedule" component={ScheduleScreen} />
    <Tabs.Screen name="Chats" component={ChatsScreen} />
    <Tabs.Screen name="Patients" component={PatientsScreen} />
    <Tabs.Screen name="Profile" component={ProfileScreen} />
  </Tabs.Navigator>
);

/** Changing the theme rebuilds the whole tree; the vet must stay on the same screen. */
let cached: InitialState | undefined;

/** Server events that are not tied to a screen. */
const Background: React.FC = () => {
  useEffect(() => {
    // Once, right after the first sign-in.
    const {lockOffered, lockEnabled, set} = useSession.getState();
    if (!lockOffered && !lockEnabled) {
      set({lockOffered: true});
      navigationRef.navigate('LockSetup');
    }
  }, []);
  useEffect(() => {
    const stop = vetRepository.onEvent(async e => {
      if (e.type === 'incomingCall') {
        const w = await vetRepository.workspace(e.consultId).catch(() => null);
        if (w) {
          useCall.getState().incoming({consultId: e.consultId, farmId: w.farm.id, farmerName: w.farm.farmerName, farmName: w.farm.name, attemptsLeft: w.attemptsLeft}, e.mode);
        }
      }
    });
    const id = IS_MOCK ? setInterval(tick, 1000) : undefined;
    return () => {
      stop();
      clearInterval(id);
    };
  }, []);
  return null;
};

export const RootNavigator: React.FC = () => {
  const {colors, isDarkMode} = useTheme();
  const {hydrated, signedIn, language, introSeen} = useSession();
  if (!hydrated) {
    return <View style={[styles.fill, {backgroundColor: colors.background}]} />;
  }
  const base = isDarkMode ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer
      ref={navigationRef}
      initialState={cached}
      onStateChange={s => {
        cached = s;
      }}
      theme={{...base, colors: {...base.colors, primary: colors.primary, background: colors.background, card: colors.surface, text: colors.textPrimary, border: colors.border}}}>
      <Stack.Navigator screenOptions={{headerShown: false, animation: 'slide_from_right', animationDuration: 260}} initialRouteName={signedIn ? 'Main' : !language ? 'Language' : introSeen ? 'SignIn' : 'Intro'}>
        {signedIn ? (
          <>
            <Stack.Screen name="Main" component={Main} />
            <Stack.Screen name="Queue" component={QueueScreen} />
            <Stack.Screen name="Appointment" component={AppointmentScreen} />
            <Stack.Screen name="Availability" component={AvailabilityScreen} />
            <Stack.Screen name="Room" component={RoomScreen} />
            <Stack.Screen name="ConsultDone" component={ConsultDoneScreen} options={{animation: 'fade', gestureEnabled: false}} />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen name="Summary" component={SummaryScreen} />
            <Stack.Screen name="RxBuilder" component={BuilderScreen} options={{gestureEnabled: false}} />
            <Stack.Screen name="RxList" component={RxListScreen} />
            <Stack.Screen name="RxDetail" component={RxDetailScreen} />
            <Stack.Screen name="Outcome" component={OutcomeScreen} />
            <Stack.Screen name="OutsideList" component={OutsideListScreen} />
            <Stack.Screen name="OutsideReview" component={OutsideReviewScreen} />
            <Stack.Screen name="LabList" component={LabListScreen} />
            <Stack.Screen name="LabDetail" component={LabDetailScreen} />
            <Stack.Screen name="LabRequest" component={LabRequestScreen} />
            <Stack.Screen name="Patient" component={PatientScreen} />
            <Stack.Screen name="History" component={HistoryScreen} />
            <Stack.Screen name="Earnings" component={EarningsScreen} />
            <Stack.Screen name="Analytics" component={AnalyticsScreen} />
            <Stack.Screen name="Notices" component={NoticesScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="FarmerView" component={FarmerViewScreen} />
            <Stack.Screen name="Reviews" component={ReviewsScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="QuickReplies" component={QuickRepliesScreen} />
            <Stack.Screen name="LockSetup" component={LockSetupScreen} options={{animation: 'fade_from_bottom'}} />
            <Stack.Screen name="Help" component={HelpScreen} />
            <Stack.Screen name="FeedLab" component={FeedLabScreen} />
            <Stack.Screen name="CaseReports" component={CaseReportsScreen} />
            <Stack.Screen name="CaseRequest" component={CaseRequestScreen} />
            <Stack.Screen name="CaseReport" component={CaseReportScreen} options={{gestureEnabled: false}} />
            <Stack.Screen name="Vaccination" component={VaccinationScreen} />
            <Stack.Screen name="VaccineSchedule" component={VaccineScheduleScreen} />
            {IS_MOCK ? <Stack.Screen name="Demo" component={DemoScreen} /> : null}
          </>
        ) : (
          <>
            <Stack.Screen name="Language" component={LanguageScreen} />
            <Stack.Screen name="Intro" component={IntroScreen} />
            <Stack.Screen name="SignIn" component={SignInScreen} options={{animation: 'fade'}} />
            <Stack.Screen name="Apply" component={ApplyScreen} />
            <Stack.Screen name="ApplicationStatus" component={ApplicationStatusScreen} />
          </>
        )}
      </Stack.Navigator>
      {signedIn ? (
        <>
          <Background />
          <IncomingRequest />
          <CallHost />
        </>
      ) : null}
      <LockHost />
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({fill: {flex: 1}});
