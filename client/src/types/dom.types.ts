import type { ElementType, HTMLElementType } from "react";

export type CNMap<N extends string> = { readonly [NAME in N]: string | undefined };
export type ComponentCreationType<P> = ElementType<P, HTMLElementType>;
