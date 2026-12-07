import type { BluetoothDeviceType, LaunchAction, LaunchActionType } from "@repo/shared";
import type { ReactElement, ReactNode } from "react";
import {
	IconBluetooth,
	IconCamera,
	IconDeviceDesktop,
	IconDeviceGamepad2,
	IconDeviceMobile,
	IconDeviceTablet,
	IconDeviceTv,
	IconHeadphones,
	IconHeadset,
	IconKeyboard,
	IconMouse,
	IconPlayerPlay,
	IconPrinter,
	IconQuestionMark,
	IconRouter,
	IconScan,
	IconVideo,
	IconVolume,
	IconWifi,
} from "@tabler/icons-react";
import { Homepage } from "./components/views/Homepage/Homepage";
import { Settings } from "./components/views/Settings/Settings";
import { WebView } from "./components/ui/WebView/WebView";
import type { ViewBaseParams } from "./types/view.types";

export const LAUNCH_ACTION_META: {
	readonly [ACTION in LaunchActionType]: {
		readonly act: (action: Extract<LaunchAction, { readonly action: ACTION }>) => unknown;
	};
} = {
	none: { act: () => void 0 },
	redirect: { act: ({ url }) => window.location.assign(url) },
};

export const VIEW_RENDERERS = {
	HOME: () => <Homepage />,
	SETTINGS: () => <Settings />,
	WEB: (props, url: string) => <WebView url={url} key={`web--${url}`} />,
} satisfies {
	readonly [NAME in string]: (props: ViewBaseParams, ...args: never[]) => ReactNode;
};

export const BLUE_TOOTH_TYPE_CLIENT_META: {
	readonly [TYPE in BluetoothDeviceType]: {
		renderIcon: () => ReactElement<{ readonly className: string }>;
	};
} = {
	"audio-card": { renderIcon: () => <IconVolume /> },
	"audio-headphones": { renderIcon: () => <IconHeadphones /> },
	"audio-headset": { renderIcon: () => <IconHeadset /> },
	"camera-photo": { renderIcon: () => <IconCamera /> },
	"camera-video": { renderIcon: () => <IconVideo /> },
	computer: { renderIcon: () => <IconDeviceDesktop /> },
	generic: { renderIcon: () => <IconBluetooth /> },
	"input-gaming": { renderIcon: () => <IconDeviceGamepad2 /> },
	"input-keyboard": { renderIcon: () => <IconKeyboard /> },
	"input-mouse": { renderIcon: () => <IconMouse /> },
	"input-tablet": { renderIcon: () => <IconDeviceTablet /> },
	modem: { renderIcon: () => <IconRouter /> },
	"multimedia-player": { renderIcon: () => <IconPlayerPlay /> },
	"network-wireless": { renderIcon: () => <IconWifi /> },
	phone: { renderIcon: () => <IconDeviceMobile /> },
	printer: { renderIcon: () => <IconPrinter /> },
	scanner: { renderIcon: () => <IconScan /> },
	unknown: { renderIcon: () => <IconQuestionMark /> },
	"video-display": { renderIcon: () => <IconDeviceTv /> },
};
