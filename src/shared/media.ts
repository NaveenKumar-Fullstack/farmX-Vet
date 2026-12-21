import {NativeModules} from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';
import type {Attachment} from '@/domain/types';

/** Photos and videos from the phone. An empty list means the person closed the picker. */
export const pickMedia = async (from: 'camera' | 'gallery', opts: {photosOnly?: boolean; multiple?: boolean} = {}): Promise<Omit<Attachment, 'id'>[]> => {
  try {
    const mediaType = opts.photosOnly || from === 'camera' ? 'photo' : 'any';
    const got = from === 'camera' ? await ImagePicker.openCamera({mediaType, compressImageQuality: 0.8}) : await ImagePicker.openPicker({mediaType, multiple: !!opts.multiple, maxFiles: 5, compressImageQuality: 0.8});
    return (Array.isArray(got) ? got : [got]).map(f => ({
      kind: f.mime.startsWith('video') ? 'VIDEO' : 'IMAGE',
      name: f.path.split('/').pop() ?? 'file',
      uri: f.path,
    }));
  } catch {
    return [];
  }
};

/** A square portrait, cropped by the person. */
export const pickPortrait = async (title: string): Promise<string | null> => {
  try {
    const f = await ImagePicker.openPicker({mediaType: 'photo', cropping: true, width: 600, height: 600, cropperCircleOverlay: true, cropperToolbarTitle: title});
    return f.path;
  } catch {
    return null;
  }
};

/** The phone's own ringtone or notification sound (RingModule.kt). Silent where it does not exist. */
interface Ring {
  play(kind: 'call' | 'request'): void;
  stop(): void;
}
const native = NativeModules.FarmxRing as Ring | undefined;
export const ring: Ring = {play: k => native?.play(k), stop: () => native?.stop()};
