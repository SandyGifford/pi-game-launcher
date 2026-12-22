# Raspberry Pi setup

## Operating system

This repository was designed with a Raspberry Pi 5 in mind; any Linux distro with
[these installs](#installs) should work, but this guide is written specifically for Pi OS.

## Installs

|                | description                             |                                |
| -------------: | :-------------------------------------- | :----------------------------- |
|        `nmcli` | Wifi management                         | [guide](#wi-fi-permissions)    |
| `bluetoothctl` | Bluetooth management                    |                                |
|   `node`/`npm` | Package management/backend environment  | [guide](#nodejs)               |
|       Chromium | Frontend environment                    | [guide](#chromium-and-labwc)   |
|        `labwc` | Wayland compositor for running Chromium | [guide](#chromium-and-labwc)   |
|          `git` | Version control                         | [guide](#git-and-the-launcher) |

## Node.js

Install Node.js 26 or newer. The repository is unopinionated on Node install method. Most users will
find [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) easiest:

```sh
nvm install 26
node --version
npm --version
```

## Chromium and labwc

Check to see if Chromium and labwc are installed and install them if not: needed:

```sh
command -v chromium
command -v labwc
sudo apt install chromium labwc
```

Use a Wayland session with labwc as the desktop compositor. You can use the following
`~/.config/labwc/autostart` to open the launcher in Chromium's kiosk mode when labwc starts:

```sh
set -- "${PGL_KIOSK_URL:-http://localhost:3000}" --ozone-platform=wayland
if [ "${PGL_KIOSK:-1}" != 0 ]; then
    set -- --kiosk "$@"
fi
chromium "$@" &
```

Set `PGL_KIOSK_URL` to override the launcher URL. Set `PGL_KIOSK=0` to disable kiosk mode and allow
Chromium DevTools.

For development, run `npm run dev`, then start labwc from a separate console with:

```sh
PGL_KIOSK=0 PGL_KIOSK_URL=http://localhost:5173 labwc
```

Use the URL printed by Vite if port 5173 is already in use.

## Wi-Fi permissions

The launcher uses NetworkManager's `nmcli` to connect to Wi-Fi. Install NetworkManager and polkit if
they are not already installed:

```sh
sudo apt install network-manager polkitd
systemctl is-active NetworkManager
```

NetworkManager needs to be active; configuring it alongside another network manager is outside of
the scope of these notes. For a server running as `launcher`, create
`/etc/polkit-1/rules.d/49-pi-game-launcher-network-control.rules` as root with the following
contents. Replace `launcher` with the actual server user if different:

```js
polkit.addRule(function (action, subject) {
	if (
		subject.user === "launcher" &&
		(action.id === "org.freedesktop.NetworkManager.network-control" ||
			action.id === "org.freedesktop.NetworkManager.wifi.scan" ||
			action.id === "org.freedesktop.NetworkManager.settings.modify.system")
	) {
		return polkit.Result.YES;
	}
});
```

> ### CAREFUL
>
> These permissions apply to **all processes** running as that user, not just the launcher. They
> allow Wi-Fi scans, control of network connections, and modification of system-wide connection
> profiles, not only Wi-Fi. It does not restrict the rule to the launcher!

Check the effective permissions from a shell running as the server user:

```sh
nmcli general permissions
```

`org.freedesktop.NetworkManager.network-control`, `org.freedesktop.NetworkManager.wifi.scan`, and
`org.freedesktop.NetworkManager.settings.modify.system` should report `yes`. Remove the rule to
revoke these grants.

## Git and the launcher

Install Git if needed, clone the repository, and build the launcher:

```sh
sudo apt install git
git clone https://github.com/SandyGifford/pi-game-launcher.git
cd pi-game-launcher
npm ci
npm run build
npm run start
```

Open `http://localhost:3000` in Chromium. Run the server as the same user named in the Wi-Fi rule
below. See the [project README](README.md) for development commands and configuration.
