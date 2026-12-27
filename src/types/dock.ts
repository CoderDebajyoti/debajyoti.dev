export interface DockApp {
  id: string;
  name: string;
  isPinned: boolean;
  canBeClosed?: boolean;
}

export interface WindowState {
  spaceId?: number;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
}
