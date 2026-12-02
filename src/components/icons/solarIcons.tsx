import React from 'react';
import {
  AddBoldIcon,
  AddLinearIcon,
  AltArrowDownBoldIcon,
  AltArrowDownLinearIcon,
  ArrowRightUpBoldIcon,
  ArrowRightUpLinearIcon,
  BoltBoldIcon,
  BoltLinearIcon,
  CalendarBoldIcon,
  CalendarLinearIcon,
  CheckBoldIcon,
  CheckCircleBoldIcon,
  CheckCircleLinearIcon,
  CheckLinearIcon,
  CheckSquareBoldIcon,
  CheckSquareLinearIcon,
  ClapperboardBoldIcon,
  ClapperboardLinearIcon,
  ClipboardBoldIcon,
  ClipboardLinearIcon,
  ClockCircleBoldIcon,
  ClockCircleLinearIcon,
  CloseBoldIcon,
  CloseLinearIcon,
  CopyBoldIcon,
  CopyLinearIcon,
  DangerCircleBoldIcon,
  DangerCircleLinearIcon,
  DisketteBoldIcon,
  DisketteLinearIcon,
  DownloadBoldIcon,
  DownloadLinearIcon,
  FolderBoldIcon,
  FolderLinearIcon,
  InfoCircleBoldIcon,
  InfoCircleLinearIcon,
  KeyBoldIcon,
  KeyLinearIcon,
  LayersBoldIcon,
  LayersLinearIcon,
  LinkBoldIcon,
  LinkLinearIcon,
  ListBoldIcon,
  ListLinearIcon,
  MagnifierBoldIcon,
  MagnifierLinearIcon,
  MinusBoldIcon,
  MinusLinearIcon,
  MoonBoldIcon,
  MoonLinearIcon,
  MusicNoteBoldIcon,
  MusicNoteLinearIcon,
  NotesBoldIcon,
  NotesLinearIcon,
  PanelLeftCloseBoldIcon,
  PanelLeftCloseLinearIcon,
  PanelLeftOpenBoldIcon,
  PanelLeftOpenLinearIcon,
  RefreshBoldIcon,
  RefreshLinearIcon,
  RestartBoldIcon,
  RestartLinearIcon,
  ServerBoldIcon,
  ServerLinearIcon,
  StopBoldIcon,
  StopLinearIcon,
  SunBoldIcon,
  SunLinearIcon,
  TrashBinTrashBoldIcon,
  TrashBinTrashLinearIcon,
  Tuning2BoldIcon,
  Tuning2LinearIcon,
  UndoLeftRoundBoldIcon,
  UndoLeftRoundLinearIcon,
  UploadBoldIcon,
  UploadLinearIcon,
  type IconProps as BaseSolarIconProps,
} from '@solar-icons/react';

export type SolarWeight = 'Linear' | 'Bold';

export interface SolarIconProps extends Omit<BaseSolarIconProps, 'color'> {
  size?: number | string;
  color?: string;
  weight?: SolarWeight;
  strokeWidth?: number | string;
}

type RawSolarComp = React.ComponentType<BaseSolarIconProps>;

function createSolarIcon(LinearComp: RawSolarComp, BoldComp: RawSolarComp) {
  const IconWrapper: React.FC<SolarIconProps> = ({
    size = 16,
    weight = 'Linear',
    strokeWidth,
    className,
    color,
    ...rest
  }) => {
    if (weight === 'Bold') {
      const cls = className ? `solar-bold-icon ${className}` : 'solar-bold-icon';
      return (
        <BoldComp
          size={size}
          color={color}
          shapeRendering="geometricPrecision"
          className={cls}
          {...rest}
        />
      );
    }
    const cls = className ? `solar-linear-icon ${className}` : 'solar-linear-icon';
    return (
      <LinearComp
        size={size}
        color={color}
        strokeWidth={strokeWidth ?? 1.75}
        shapeRendering="geometricPrecision"
        className={cls}
        {...rest}
      />
    );
  };
  return IconWrapper;
}

export const AlertCircle = createSolarIcon(DangerCircleLinearIcon, DangerCircleBoldIcon);
export const ArrowUpRight = createSolarIcon(ArrowRightUpLinearIcon, ArrowRightUpBoldIcon);
export const Calendar = createSolarIcon(CalendarLinearIcon, CalendarBoldIcon);
export const Check = createSolarIcon(CheckLinearIcon, CheckBoldIcon);
export const CheckCircle2 = createSolarIcon(CheckCircleLinearIcon, CheckCircleBoldIcon);
export const CheckSquare = createSolarIcon(CheckSquareLinearIcon, CheckSquareBoldIcon);
export const ChevronDown = createSolarIcon(AltArrowDownLinearIcon, AltArrowDownBoldIcon);
export const Clipboard = createSolarIcon(ClipboardLinearIcon, ClipboardBoldIcon);
export const Clock = createSolarIcon(ClockCircleLinearIcon, ClockCircleBoldIcon);
export const Cookie = createSolarIcon(KeyLinearIcon, KeyBoldIcon);
export const Copy = createSolarIcon(CopyLinearIcon, CopyBoldIcon);
export const Download = createSolarIcon(DownloadLinearIcon, DownloadBoldIcon);
export const Film = createSolarIcon(ClapperboardLinearIcon, ClapperboardBoldIcon);
export const FolderOpen = createSolarIcon(FolderLinearIcon, FolderBoldIcon);
export const HardDrive = createSolarIcon(ServerLinearIcon, ServerBoldIcon);
export const Info = createSolarIcon(InfoCircleLinearIcon, InfoCircleBoldIcon);
export const Layers = createSolarIcon(LayersLinearIcon, LayersBoldIcon);
export const Link2 = createSolarIcon(LinkLinearIcon, LinkBoldIcon);
export const ListVideo = createSolarIcon(ListLinearIcon, ListBoldIcon);
export const Loader2 = createSolarIcon(RefreshLinearIcon, RefreshBoldIcon);
export const Minus = createSolarIcon(MinusLinearIcon, MinusBoldIcon);
export const Moon = createSolarIcon(MoonLinearIcon, MoonBoldIcon);
export const Music = createSolarIcon(MusicNoteLinearIcon, MusicNoteBoldIcon);
export const PanelLeftClose = createSolarIcon(PanelLeftCloseLinearIcon, PanelLeftCloseBoldIcon);
export const PanelLeftOpen = createSolarIcon(PanelLeftOpenLinearIcon, PanelLeftOpenBoldIcon);
export const Plus = createSolarIcon(AddLinearIcon, AddBoldIcon);
export const RefreshCw = createSolarIcon(RestartLinearIcon, RestartBoldIcon);
export const RotateCcw = createSolarIcon(UndoLeftRoundLinearIcon, UndoLeftRoundBoldIcon);
export const Save = createSolarIcon(DisketteLinearIcon, DisketteBoldIcon);
export const Search = createSolarIcon(MagnifierLinearIcon, MagnifierBoldIcon);
export const SlidersHorizontal = createSolarIcon(Tuning2LinearIcon, Tuning2BoldIcon);
export const Square = createSolarIcon(StopLinearIcon, StopBoldIcon);
export const Subtitles = createSolarIcon(NotesLinearIcon, NotesBoldIcon);
export const Sun = createSolarIcon(SunLinearIcon, SunBoldIcon);
export const Trash2 = createSolarIcon(TrashBinTrashLinearIcon, TrashBinTrashBoldIcon);
export const Upload = createSolarIcon(UploadLinearIcon, UploadBoldIcon);
export const X = createSolarIcon(CloseLinearIcon, CloseBoldIcon);
export const Zap = createSolarIcon(BoltLinearIcon, BoltBoldIcon);
