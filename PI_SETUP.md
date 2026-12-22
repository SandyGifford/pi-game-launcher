# Raspberry Pi setup

## Operating system

This repository was designed with a Raspberry Pi 5 in mind; any Linux distro with
[these installs](#installs) should work, but this guide is written specifically for Pi OS.

Examples assume the user is `launcher` and the checkout is at `/home/launcher/pi-game-launcher`.

## Installs

|                | description                                   |                                |
| -------------: | :-------------------------------------------- | :----------------------------- |
|        `nmcli` | Wifi management                               | [guide](#permissions)          |
| `bluetoothctl` | Bluetooth management                          |                                |
|   `node`/`npm` | Package management/backend environment        | [guide](#nodejs)               |
|       Chromium | Frontend environment                          | [guide](#chromium-and-labwc)   |
|        `labwc` | Wayland compositor for running Chromium       | [guide](#chromium-and-labwc)   |
|          `git` | Version control                               | [guide](#git-and-the-launcher) |

## Node.js

Install Node.js 26 or newer. The repository is unopinionated on Node install method. Most users will
find [nvm](https://github.com/nvm-sh/nvm#installing-and-updating) easiest:

```sh
nvm install 26
node --version
npm --version
```

## Chromium and labwc

Check that Chromium and labwc are installed:

```sh
command -v chromium
command -v labwc
sudo apt install chromium labwc
```

Create `~/.config/labwc/autostart`:

```sh
#!/bin/sh

url="${PGL_KIOSK_URL:-http://localhost:3000}"

(
    while ! curl --fail --silent --output /dev/null --connect-timeout 2 --max-time 3 "$url"; do
        echo "Waiting for launcher at $url" >&2
        sleep 2
    done

    set -- "$url" --ozone-platform=wayland
    if [ "${PGL_KIOSK:-1}" != 0 ]; then
        set -- --kiosk "$@"
    fi
    exec chromium "$@"
) &
```

Make it executable with `chmod +x ~/.config/labwc/autostart`. Set `PGL_KIOSK_URL` to override the
launcher URL or `PGL_KIOSK=0` to disable kiosk mode and allow Chromium DevTools.

For development, run `npm run dev`, then start labwc from a separate console with:

```sh
PGL_KIOSK=0 PGL_KIOSK_URL=http://localhost:5173 labwc
```

Use the URL printed by Vite if port 5173 is already in use.

## Permissions

The launcher uses NetworkManager's `nmcli` to connect to Wi-Fi. Install NetworkManager and polkit if
they are not already installed:

```sh
sudo apt install network-manager polkitd
systemctl is-active NetworkManager
```

NetworkManager needs to be active; configuring it alongside another network manager is outside of
the scope of these notes. Create `/etc/polkit-1/rules.d/49-pi-game-launcher.rules` as root:

```js
polkit.addRule(function (action, subject) {
	if (
		subject.user === "launcher" &&
		(action.id === "org.freedesktop.NetworkManager.network-control" ||
			action.id === "org.freedesktop.NetworkManager.wifi.scan" ||
			action.id === "org.freedesktop.NetworkManager.settings.modify.system" ||
			action.id === "org.freedesktop.login1.power-off" ||
			action.id === "org.freedesktop.login1.power-off-multiple-sessions" ||
			action.id === "org.freedesktop.login1.reboot" ||
			action.id === "org.freedesktop.login1.reboot-multiple-sessions")
	) {
		return polkit.Result.YES;
	}
});
```

> ### CAREFUL
>
> These permissions apply to **all processes** running as that user, not just the launcher. They
> allow Wi-Fi scans, control of network connections, modification of system-wide connection
> profiles, and shutdown and restart.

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

Open `http://localhost:3000` in Chromium. Run the server as the same user named in the polkit rule
above. See the [project README](README.md) for development commands and configuration.

## Starting on boot

The following configuration starts the launcher on boot.

Create `/etc/systemd/system/pi-game-launcher.service`:

```ini
[Unit]
Description=Pi Game Launcher Startup

[Service]
Type=oneshot
User=launcher
WorkingDirectory=/home/launcher/pi-game-launcher
ExecStart=/bin/bash -lc 'source /home/launcher/.nvm/nvm.sh && nvm use 26 && npm run startup'
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

This example uses nvm. If Node is installed another way, adjust `ExecStart` so that `node` and `npm`
are available to the service. Build the launcher before enabling the service.

Create `/etc/systemd/system/getty@tty1.service.d/autologin.conf`:

```ini
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin launcher --noclear - ${TERM}
```

Append the following to `~/.profile` to start labwc on tty1:

```sh
if [ -t 0 ] && [ "$(tty)" = /dev/tty1 ] && [ -z "${WAYLAND_DISPLAY:-}" ]; then
    labwc
fi
```

Finally, reload the unit definitions and enable the server for the next boot:

```sh
sudo systemctl daemon-reload
sudo systemctl enable pi-game-launcher.service
```

After a reboot, labwc waits for the server and opens Chromium. If it stays waiting, check
`systemctl status pi-game-launcher.service` and `journalctl -u pi-game-launcher.service`.
