import React from 'react';
import {
  AddBoldIcon,
  AddOutlineIcon,
  AltArrowDownBoldIcon,
  AltArrowDownOutlineIcon,
  ArrowRightUpBoldIcon,
  ArrowRightUpOutlineIcon,
  BoltBoldIcon,
  BoltOutlineIcon,
  CalendarBoldIcon,
  CalendarOutlineIcon,
  CheckBoldIcon,
  CheckCircleBoldIcon,
  CheckCircleOutlineIcon,
  CheckOutlineIcon,
  CheckSquareBoldIcon,
  CheckSquareOutlineIcon,
  ClapperboardBoldIcon,
  ClapperboardOutlineIcon,
  ClipboardBoldIcon,
  ClipboardOutlineIcon,
  ClockCircleBoldIcon,
  ClockCircleOutlineIcon,
  CloseBoldIcon,
  CloseOutlineIcon,
  CopyBoldIcon,
  CopyOutlineIcon,
  DangerCircleBoldIcon,
  DangerCircleOutlineIcon,
  DisketteBoldIcon,
  DisketteOutlineIcon,
  DownloadBoldIcon,
  DownloadOutlineIcon,
  FolderBoldIcon,
  FolderOutlineIcon,
  InfoCircleBoldIcon,
  InfoCircleOutlineIcon,
  KeyBoldIcon,
  KeyOutlineIcon,
  LayersBoldIcon,
  LayersOutlineIcon,
  LinkBoldIcon,
  LinkOutlineIcon,
  ListBoldIcon,
  ListOutlineIcon,
  MagnifierBoldIcon,
  MagnifierOutlineIcon,
  MinusBoldIcon,
  MinusOutlineIcon,
  MoonBoldIcon,
  MoonOutlineIcon,
  MusicNoteBoldIcon,
  MusicNoteOutlineIcon,
  NotesBoldIcon,
  NotesOutlineIcon,
  PanelLeftCloseBoldIcon,
  PanelLeftCloseOutlineIcon,
  PanelLeftOpenBoldIcon,
  PanelLeftOpenOutlineIcon,
  RefreshBoldIcon,
  RefreshOutlineIcon,
  RestartBoldIcon,
  RestartOutlineIcon,
  ServerBoldIcon,
  ServerOutlineIcon,
  StopBoldIcon,
  StopOutlineIcon,
  SunBoldIcon,
  SunOutlineIcon,
  TrashBinTrashBoldIcon,
  TrashBinTrashOutlineIcon,
  Tuning2BoldIcon,
  Tuning2OutlineIcon,
  UndoLeftRoundBoldIcon,
  UndoLeftRoundOutlineIcon,
  UploadBoldIcon,
  UploadOutlineIcon,
  type IconProps as BaseSolarIconProps,
} from '@solar-icons/react';

export type SolarWeight = 'Outline' | 'Bold';

export interface SolarIconProps extends Omit<BaseSolarIconProps, 'color'> {
  size?: number | string;
  color?: string;
  weight?: SolarWeight;
  strokeWidth?: number | string;
}

type RawSolarComp = React.ComponentType<BaseSolarIconProps>;

function createSolarIcon(OutlineComp: RawSolarComp, BoldComp: RawSolarComp) {
  const IconWrapper: React.FC<SolarIconProps> = ({
    size = 16,
    weight = 'Outline',
    strokeWidth,
    className,
    color,
    ...rest
  }) => {
    if (weight === 'Bold') {
      const cls = className ? `solar-bold-icon ${className}` : 'solar-bold-icon';
      return <BoldComp size={size} color={color} className={cls} {...rest} />;
    }
    const cls = className ? `solar-outline-icon ${className}` : 'solar-outline-icon';
    return (
      <OutlineComp
        size={size}
        color={color}
        strokeWidth={strokeWidth ?? 1}
        className={cls}
        {...rest}
      />
    );
  };
  return IconWrapper;
}

export const AlertCircle = createSolarIcon(DangerCircleOutlineIcon, DangerCircleBoldIcon);
export const ArrowUpRight = createSolarIcon(ArrowRightUpOutlineIcon, ArrowRightUpBoldIcon);
export const Calendar = createSolarIcon(CalendarOutlineIcon, CalendarBoldIcon);
export const Check = createSolarIcon(CheckOutlineIcon, CheckBoldIcon);
export const CheckCircle2 = createSolarIcon(CheckCircleOutlineIcon, CheckCircleBoldIcon);
export const CheckSquare = createSolarIcon(CheckSquareOutlineIcon, CheckSquareBoldIcon);
export const ChevronDown = createSolarIcon(AltArrowDownOutlineIcon, AltArrowDownBoldIcon);
export const Clipboard = createSolarIcon(ClipboardOutlineIcon, ClipboardBoldIcon);
export const Clock = createSolarIcon(ClockCircleOutlineIcon, ClockCircleBoldIcon);
export const Cookie = createSolarIcon(KeyOutlineIcon, KeyBoldIcon);
export const Copy = createSolarIcon(CopyOutlineIcon, CopyBoldIcon);
export const Download = createSolarIcon(DownloadOutlineIcon, DownloadBoldIcon);
export const Film = createSolarIcon(ClapperboardOutlineIcon, ClapperboardBoldIcon);
export const FolderOpen = createSolarIcon(FolderOutlineIcon, FolderBoldIcon);
export const HardDrive = createSolarIcon(ServerOutlineIcon, ServerBoldIcon);
export const Info = createSolarIcon(InfoCircleOutlineIcon, InfoCircleBoldIcon);
export const Layers = createSolarIcon(LayersOutlineIcon, LayersBoldIcon);
export const Link2 = createSolarIcon(LinkOutlineIcon, LinkBoldIcon);
export const ListVideo = createSolarIcon(ListOutlineIcon, ListBoldIcon);
export const Loader2 = createSolarIcon(RefreshOutlineIcon, RefreshBoldIcon);
export const Minus = createSolarIcon(MinusOutlineIcon, MinusBoldIcon);
export const Moon = createSolarIcon(MoonOutlineIcon, MoonBoldIcon);
export const Music = createSolarIcon(MusicNoteOutlineIcon, MusicNoteBoldIcon);
export const PanelLeftClose = createSolarIcon(PanelLeftCloseOutlineIcon, PanelLeftCloseBoldIcon);
export const PanelLeftOpen = createSolarIcon(PanelLeftOpenOutlineIcon, PanelLeftOpenBoldIcon);
export const Plus = createSolarIcon(AddOutlineIcon, AddBoldIcon);
export const RefreshCw = createSolarIcon(RestartOutlineIcon, RestartBoldIcon);
export const RotateCcw = createSolarIcon(UndoLeftRoundOutlineIcon, UndoLeftRoundBoldIcon);
export const Save = createSolarIcon(DisketteOutlineIcon, DisketteBoldIcon);
export const Search = createSolarIcon(MagnifierOutlineIcon, MagnifierBoldIcon);
export const SlidersHorizontal = createSolarIcon(Tuning2OutlineIcon, Tuning2BoldIcon);
export const Square = createSolarIcon(StopOutlineIcon, StopBoldIcon);
export const Subtitles = createSolarIcon(NotesOutlineIcon, NotesBoldIcon);
export const Sun = createSolarIcon(SunOutlineIcon, SunBoldIcon);
export const Trash2 = createSolarIcon(TrashBinTrashOutlineIcon, TrashBinTrashBoldIcon);
export const Upload = createSolarIcon(UploadOutlineIcon, UploadBoldIcon);
export const X = createSolarIcon(CloseOutlineIcon, CloseBoldIcon);
export const Zap = createSolarIcon(BoltOutlineIcon, BoltBoldIcon);
