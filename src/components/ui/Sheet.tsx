import React from 'react';
import { Modal, ModalProps } from './Modal';

// Bảng trượt từ dưới lên trên điện thoại, hộp giữa màn hình từ 768px.
// Dùng cho đăng nhập, chốt kèo, chia bill, chia sẻ.
export const Sheet: React.FC<Omit<ModalProps, 'placement'>> = (props) => (
  <Modal maxWidth="lg" {...props} placement="sheet" />
);
