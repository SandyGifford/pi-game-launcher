import { arrayOfAll, type BluetoothDeviceType, type LaunchableType } from "@repo/shared";
import { resolve } from "node:path";

export const ROOT_DIR = resolve(import.meta.dirname, "../../");
export const BUILT_SHA_PATH = resolve(ROOT_DIR, ".built-sha");
export const SERVER_DIR = resolve(ROOT_DIR, "server");
export const CLIENT_DIR = resolve(ROOT_DIR, "client");
export const CLIENT_DIST_DIR = resolve(CLIENT_DIR, "dist");
export const SHELL_SCRIPTS_DIR = resolve(SERVER_DIR, "shell-scripts");
export const STATIC_DIR = resolve(SERVER_DIR, "static");

export const BLUETOOTH_DEVICE_TYPES = arrayOfAll<BluetoothDeviceType>()(
	"audio-card",
	"audio-headphones",
	"audio-headset",
	"camera-photo",
	"camera-video",
	"computer",
	"generic",
	"input-gaming",
	"input-keyboard",
	"input-mouse",
	"input-tablet",
	"modem",
	"multimedia-player",
	"network-wireless",
	"phone",
	"printer",
	"scanner",
	"unknown",
	"video-display"
);

export const LAUNCHABLE_TYPES = arrayOfAll<LaunchableType>()("APP", "SHELL", "URL");
