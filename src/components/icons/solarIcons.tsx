import React from 'react';
import {
  AddBoldDuotoneIcon,
  AddOutlineIcon,
  AltArrowDownBoldDuotoneIcon,
  AltArrowDownOutlineIcon,
  ArrowRightUpBoldDuotoneIcon,
  ArrowRightUpOutlineIcon,
  BoltBoldDuotoneIcon,
  BoltOutlineIcon,
  CalendarBoldDuotoneIcon,
  CalendarOutlineIcon,
  CheckBoldDuotoneIcon,
  CheckCircleBoldDuotoneIcon,
  CheckCircleOutlineIcon,
  CheckOutlineIcon,
  CheckSquareBoldDuotoneIcon,
  CheckSquareOutlineIcon,
  ClapperboardBoldDuotoneIcon,
  ClapperboardOutlineIcon,
  ClipboardBoldDuotoneIcon,
  ClipboardOutlineIcon,
  ClockCircleBoldDuotoneIcon,
  ClockCircleOutlineIcon,
  CloseBoldDuotoneIcon,
  CloseOutlineIcon,
  CopyBoldDuotoneIcon,
  CopyOutlineIcon,
  DangerCircleBoldDuotoneIcon,
  DangerCircleOutlineIcon,
  DisketteBoldDuotoneIcon,
  DisketteOutlineIcon,
  DownloadBoldDuotoneIcon,
  DownloadOutlineIcon,
  FolderBoldDuotoneIcon,
  FolderOutlineIcon,
  InfoCircleBoldDuotoneIcon,
  InfoCircleOutlineIcon,
  KeyBoldDuotoneIcon,
  KeyOutlineIcon,
  LayersBoldDuotoneIcon,
  LayersOutlineIcon,
  LinkBoldDuotoneIcon,
  LinkOutlineIcon,
  ListBoldDuotoneIcon,
  ListOutlineIcon,
  MagnifierBoldDuotoneIcon,
  MagnifierOutlineIcon,
  MinusBoldDuotoneIcon,
  MinusOutlineIcon,
  MoonBoldDuotoneIcon,
  MoonOutlineIcon,
  MusicNoteBoldDuotoneIcon,
  MusicNoteOutlineIcon,
  NotesBoldDuotoneIcon,
  NotesOutlineIcon,
  PanelLeftCloseBoldDuotoneIcon,
  PanelLeftCloseOutlineIcon,
  PanelLeftOpenBoldDuotoneIcon,
  PanelLeftOpenOutlineIcon,
  RefreshBoldDuotoneIcon,
  RefreshOutlineIcon,
  RestartBoldDuotoneIcon,
  RestartOutlineIcon,
  ServerBoldDuotoneIcon,
  ServerOutlineIcon,
  StopBoldDuotoneIcon,
  StopOutlineIcon,
  SunBoldDuotoneIcon,
  SunOutlineIcon,
  TrashBinTrashBoldDuotoneIcon,
  TrashBinTrashOutlineIcon,
  Tuning2BoldDuotoneIcon,
  Tuning2OutlineIcon,
  UndoLeftRoundBoldDuotoneIcon,
  UndoLeftRoundOutlineIcon,
  UploadBoldDuotoneIcon,
  UploadOutlineIcon,
  type IconProps as BaseSolarIconProps,
} from '@solar-icons/react';

export type SolarWeight = 'Outline' | 'BoldDuotone';

export interface SolarIconProps extends Omit<BaseSolarIconProps, 'color'> {
  size?: number | string;
  color?: string;
  weight?: SolarWeight;
  strokeWidth?: number | string;
}

type RawSolarComp = React.ComponentType<BaseSolarIconProps>;

function createSolarIcon(OutlineComp: RawSolarComp, BoldDuotoneComp: RawSolarComp) {
  const IconWrapper: React.FC<SolarIconProps> = ({
    size = 16,
    weight = 'Outline',
    strokeWidth,
    className,
    color,
    ...rest
  }) => {
    if (weight === 'BoldDuotone') {
      const cls = className ? `solar-duotone-icon ${className}` : 'solar-duotone-icon';
      return <BoldDuotoneComp size={size} color={color} className={cls} {...rest} />;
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

export const AlertCircle = createSolarIcon(DangerCircleOutlineIcon, DangerCircleBoldDuotoneIcon);
export const ArrowUpRight = createSolarIcon(ArrowRightUpOutlineIcon, ArrowRightUpBoldDuotoneIcon);
export const Calendar = createSolarIcon(CalendarOutlineIcon, CalendarBoldDuotoneIcon);
export const Check = createSolarIcon(CheckOutlineIcon, CheckBoldDuotoneIcon);
export const CheckCircle2 = createSolarIcon(CheckCircleOutlineIcon, CheckCircleBoldDuotoneIcon);
export const CheckSquare = createSolarIcon(CheckSquareOutlineIcon, CheckSquareBoldDuotoneIcon);
export const ChevronDown = createSolarIcon(AltArrowDownOutlineIcon, AltArrowDownBoldDuotoneIcon);
export const Clipboard = createSolarIcon(ClipboardOutlineIcon, ClipboardBoldDuotoneIcon);
export const Clock = createSolarIcon(ClockCircleOutlineIcon, ClockCircleBoldDuotoneIcon);
export const Cookie = createSolarIcon(KeyOutlineIcon, KeyBoldDuotoneIcon);
export const Copy = createSolarIcon(CopyOutlineIcon, CopyBoldDuotoneIcon);
export const Download = createSolarIcon(DownloadOutlineIcon, DownloadBoldDuotoneIcon);
export const Film = createSolarIcon(ClapperboardOutlineIcon, ClapperboardBoldDuotoneIcon);
export const FolderOpen = createSolarIcon(FolderOutlineIcon, FolderBoldDuotoneIcon);
export const HardDrive = createSolarIcon(ServerOutlineIcon, ServerBoldDuotoneIcon);
export const Info = createSolarIcon(InfoCircleOutlineIcon, InfoCircleBoldDuotoneIcon);
export const Layers = createSolarIcon(LayersOutlineIcon, LayersBoldDuotoneIcon);
export const Link2 = createSolarIcon(LinkOutlineIcon, LinkBoldDuotoneIcon);
export const ListVideo = createSolarIcon(ListOutlineIcon, ListBoldDuotoneIcon);
export const Loader2 = createSolarIcon(RefreshOutlineIcon, RefreshBoldDuotoneIcon);
export const Minus = createSolarIcon(MinusOutlineIcon, MinusBoldDuotoneIcon);
export const Moon = createSolarIcon(MoonOutlineIcon, MoonBoldDuotoneIcon);
export const Music = createSolarIcon(MusicNoteOutlineIcon, MusicNoteBoldDuotoneIcon);
export const PanelLeftClose = createSolarIcon(PanelLeftCloseOutlineIcon, PanelLeftCloseBoldDuotoneIcon);
export const PanelLeftOpen = createSolarIcon(PanelLeftOpenOutlineIcon, PanelLeftOpenBoldDuotoneIcon);
export const Plus = createSolarIcon(AddOutlineIcon, AddBoldDuotoneIcon);
export const RefreshCw = createSolarIcon(RestartOutlineIcon, RestartBoldDuotoneIcon);
export const RotateCcw = createSolarIcon(UndoLeftRoundOutlineIcon, UndoLeftRoundBoldDuotoneIcon);
export const Save = createSolarIcon(DisketteOutlineIcon, DisketteBoldDuotoneIcon);
export const Search = createSolarIcon(MagnifierOutlineIcon, MagnifierBoldDuotoneIcon);
export const SlidersHorizontal = createSolarIcon(Tuning2OutlineIcon, Tuning2BoldDuotoneIcon);
export const Square = createSolarIcon(StopOutlineIcon, StopBoldDuotoneIcon);
export const Subtitles = createSolarIcon(NotesOutlineIcon, NotesBoldDuotoneIcon);
export const Sun = createSolarIcon(SunOutlineIcon, SunBoldDuotoneIcon);
export const Trash2 = createSolarIcon(TrashBinTrashOutlineIcon, TrashBinTrashBoldDuotoneIcon);
export const Upload = createSolarIcon(UploadOutlineIcon, UploadBoldDuotoneIcon);
export const X = createSolarIcon(CloseOutlineIcon, CloseBoldDuotoneIcon);
export const Zap = createSolarIcon(BoltOutlineIcon, BoltBoldDuotoneIcon);
