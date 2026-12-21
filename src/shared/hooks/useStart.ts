import {Vibration} from 'react-native';
import {navigate} from '@/navigation/navigationRef';
import {vetRepository} from '@/repositories';
import {useAction} from './useData';

/** Starts a consult and opens its room. */
export const useStart = () => {
  const {busy, run} = useAction();
  const start = async (id: string) => {
    if (await run(() => vetRepository.start(id))) {
      Vibration.vibrate(25);
      navigate('Room', {id});
    }
  };
  return {busy, start};
};
