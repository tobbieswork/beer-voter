import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';
import { IconButton, TextField, TextFieldProps } from '../ui';

type PasswordFieldProps = Omit<Extract<TextFieldProps, { multiline?: false }>, 'type' | 'trailing'>;

// Ô mật khẩu có nút hiện/ẩn
export function PasswordField(props: PasswordFieldProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <IconButton
          label={visible ? t('guest_modal.hide_password') : t('guest_modal.show_password')}
          icon={visible ? <EyeOff /> : <Eye />}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        />
      }
    />
  );
}
