import React from 'react';
import { Dialog, DialogProps } from './Dialog';

/**
 * Backwards-compatible Modal alias powered by the standardized Dialog component.
 */
export const Modal: React.FC<DialogProps> = (props) => <Dialog {...props} />;
