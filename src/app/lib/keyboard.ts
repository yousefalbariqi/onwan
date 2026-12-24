import type { KeyboardEvent } from 'react';

// Editor constitution step 30: the return key reads «تم» and simply closes the keyboard.
// (Single-line fields in the editor have no form to submit, so Enter used to do nothing.)
export const doneKey = {
  enterKeyHint: 'done' as const,
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.blur(); }
  },
};

// Links, e-mails and phone numbers: no auto-capital, auto-correct or spell check.
export const linkKeyboard = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, autoComplete: 'off' } as const;
