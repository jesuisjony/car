/// <reference types="vite/client" />

import type { JSX as ReactJSX } from 'react';

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_URL?: string;
  readonly VITE_APP_URL?: string;
  readonly VITE_WAITLIST_VIDEO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  namespace JSX {
    type Element = ReactJSX.Element;
    type ElementClass = ReactJSX.ElementClass;
    type ElementType = ReactJSX.ElementType;
    type IntrinsicAttributes = ReactJSX.IntrinsicAttributes;
    type IntrinsicElements = ReactJSX.IntrinsicElements;
  }
}
