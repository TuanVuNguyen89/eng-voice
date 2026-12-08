// How much of a view the iOS keyboard covers, to pad it so the text box stays visible.
// Measures the view on screen, so it is right below any header and above any tab bar.
// Android resizes the window for the keyboard by itself, so this is always 0 there.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Platform, type View } from 'react-native';

export function useKeyboardInset() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillChangeFrame', (e) => {
      const top = e.endCoordinates.screenY;
      ref.current?.measureInWindow((_x: number, y: number, _w: number, height: number) =>
        setInset(Math.max(0, y + height - top)),
      );
    });
    const hide = Keyboard.addListener('keyboardWillHide', () => setInset(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return { ref, inset };
}
