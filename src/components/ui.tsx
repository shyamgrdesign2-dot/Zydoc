// Upstream 1.1.0 declarations omit inferred JSX props. Keep the compatibility
// cast at this boundary, rather than disabling TypeScript in product code.
import type { ComponentType, PropsWithChildren } from 'react';
import * as T from '@dhspl-tatvacare/tesseract-ui';
type Props = PropsWithChildren<Record<string, unknown>>;
const component = (value: unknown) => value as ComponentType<Props>;
export const Button = component(T.Button);
export const Input = component(T.InputBox);
export const Checkbox = component(T.Checkbox);
export const Sidebar = component(T.Sidebar);
export const Header = component(T.Header);
export const DataTable = component(T.DataTable);
export const Dropdown = component(T.Dropdown);
export const Tabs = component(T.Tabs);
export const TabsList = component(T.TabsList);
export const TabsTrigger = component(T.TabsTrigger);
export const ThemeProvider = component(T.TesseractThemeProvider);
export const Drawer = component(T.Drawer);
export const DrawerContent = component(T.DrawerContent);
export const Badge = component(T.Badge);
