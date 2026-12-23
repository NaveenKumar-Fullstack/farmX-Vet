import {createNavigationContainerRef, type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';

export type RoomTab = 'chat' | 'case' | 'notes';

export type RootParams = {
  Language: undefined;
  Intro: undefined;
  SignIn: undefined;
  Apply: undefined;
  ApplicationStatus: undefined;
  Main: undefined;
  Queue: undefined;
  Appointment: {id: string};
  Availability: undefined;
  Room: {id: string; tab?: RoomTab};
  ConsultDone: {id: string};
  Chat: {farmId: string};
  Summary: {id: string};
  RxBuilder: {draftId?: string; farmId?: string; consultId?: string; outsideId?: string; supersedesId?: string};
  RxList: {filter?: 'drafts'} | undefined;
  RxDetail: {id: string; justSigned?: boolean};
  Outcome: {id: string};
  OutsideList: undefined;
  OutsideReview: {id: string};
  LabList: undefined;
  LabDetail: {id: string};
  LabRequest: {farmId: string; consultId?: string; flockId?: string};
  Patient: {farmId: string};
  History: undefined;
  Earnings: undefined;
  Analytics: undefined;
  Notices: undefined;
  EditProfile: undefined;
  FarmerView: undefined;
  Reviews: undefined;
  Settings: undefined;
  QuickReplies: undefined;
  LockSetup: undefined;
  Help: undefined;
  Demo: undefined;
  FeedLab: undefined;
  CaseReports: undefined;
  CaseRequest: {req: string};
  CaseReport: {id: string};
  Vaccination: undefined;
  VaccineSchedule: {id: string};
  // Bottom tabs, reachable from anywhere.
  Home: undefined;
  Schedule: undefined;
  Chats: undefined;
  Patients: undefined;
  Profile: undefined;
};

export const navigationRef = createNavigationContainerRef<RootParams>();

export type Nav = NativeStackNavigationProp<RootParams>;
export const useNav = () => useNavigation<Nav>();
export const useParams = <K extends keyof RootParams>() => useRoute<RouteProp<RootParams, K>>().params as NonNullable<RootParams[K]>;

/** For code that lives above the screens (calls, banners). */
export const navigate = <K extends keyof RootParams>(name: K, params: RootParams[K]) => {
  if (navigationRef.isReady()) {
    (navigationRef.navigate as (n: string, p: unknown) => void)(name, params);
  }
};
