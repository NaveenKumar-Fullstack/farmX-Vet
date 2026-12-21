import {I18nManager, type TextStyle, type ViewStyle} from 'react-native';

/** True when the app runs right-to-left (Urdu). Fixed for the life of the process. */
export const isRTL = (): boolean => I18nManager.isRTL;

/**
 * Style that mirrors a directional icon (back / forward arrows, chevrons) in RTL.
 * Use only for icons whose meaning is a direction — never for logos, checkmarks or media icons.
 *   <ChevronRight style={flipInRTL} />  or  <View style={[styles.icon, flipInRTL]}>
 */
export const flipInRTL: ViewStyle = I18nManager.isRTL ? {transform: [{scaleX: -1}]} : {};

/**
 * Text inputs: Android aligns typed text by its own script, not by the layout direction, so an
 * empty or numeric field would sit on the left in Urdu. Spread into TextInput styles.
 */
export const inputTextAlign: TextStyle = {textAlign: I18nManager.isRTL ? 'right' : 'left'};

/** Native-stack push animation that slides in from the reading direction's "forward" side. */
export const slideForward: 'slide_from_left' | 'slide_from_right' = I18nManager.isRTL ? 'slide_from_left' : 'slide_from_right';
