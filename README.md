# pi-game-launcher

A game and application launcher UI for the Raspberry Pi, served by a small Node server and
controlled with a gamepad.

For Raspberry Pi installation notes, see the [Pi setup guide](PI_SETUP.md).

## Requirements

|    requirement | explanation                                                                                    |
| -------------: | :--------------------------------------------------------------------------------------------- |
|        Node.js | v26 or newer, with npm; runs the server, startup, and build tools                              |
|            Git | `startup` fetches and pulls updates                                                            |
| NetworkManager | `nmcli` scans and connects to Wi-Fi networks; the server user needs permission to manage Wi-Fi |

## Packages

| package       | purpose                                 | may import              |
| :------------ | :-------------------------------------- | :---------------------- |
| `client`      | React UI                                | `shared`                |
| `server`      | Express server, serves the built client | `shared`, `shared-node` |
| `startup`     | Updates the app, then starts the server | `shared`, `shared-node` |
| `shared-node` | Node-only helpers (git, npm, processes) | `shared`                |
| `shared`      | Code usable everywhere                  | nothing                 |

ESLint enforces these boundaries.

## Scripts

| command             | does                                         |
| :------------------ | :------------------------------------------- |
| `npm run dev`       | Run server and client with hot reload        |
| `npm run build`     | Build the client                             |
| `npm run start`     | Run the server in the foreground             |
| `npm run startup`   | Update, then start the server under pm2      |
| `npm run pm2:*`     | `start`, `stop`, `logs`, `save`, `resurrect` |
| `npm run test`      | Run tests                                    |
| `npm run typecheck` | Typecheck all packages                       |
| `npm run lint`      | Lint (`lint:fix` to autofix)                 |

## Startup

`npm run startup`:

1. `git fetch`, then `git pull` if behind.
2. Install dependencies and run `npm run build` if the pull brought changes, `client/dist` is
   missing, or `.built-sha` doesn't match `HEAD`.
3. Writes the built commit to `.built-sha` (gitignored).
4. `npm run pm2:start` (start or reload).

## Configuration

Defaults live in `.env.defaults`. Put local overrides in `.env` (gitignored).

| variable | explanation                |
| -------: | :------------------------- |
|   `PORT` | Port the server listens on |

### Launchables

The buttons on the home screen come from `launchables.defaults.json`. Create a `launchables.json`,
which replaces the default list entirely. Restart the server after editing.

```json
[
	{
		"type": "APP",
		"title": "Steam",
		"iconPath": "steam.png",
		"appPath": "/home/launcher/.local/share/Steam/steam.sh",
		"launchArguments": ["-bigpicture"]
	},
	{
		"type": "URL",
		"title": "GeForce NOW",
		"iconPath": "geforce-now.png",
		"url": "https://play.geforcenow.com/"
	}
]
```

Launchables should conform to the type `NewLaunchable`:

|             field | types          | explanation                                            |
| ----------------: | :------------- | :----------------------------------------------------- |
|            `type` | all            | `APP`, `SHELL`, or `URL`                               |
|           `title` | all            | Button label                                           |
|        `iconPath` | all            | Icon file, relative to `server/static/icons`           |
|         `appPath` | `APP`          | Executable to run; `~` is not expanded                 |
|      `scriptPath` | `SHELL`        | `sh` script; relative paths use `server/shell-scripts` |
| `launchArguments` | `APP`, `SHELL` | Optional list of arguments                             |
|             `url` | `URL`          | URL to open                                            |
|         `noFrame` | `URL`          | Optional boolean                                       |

Put your own files in these gitignored folders and include `local/` in the path:

| folder                       | example                               |
| :--------------------------- | :------------------------------------ |
| `server/static/icons/local`  | `"iconPath": "local/my-game.png"`     |
| `server/shell-scripts/local` | `"scriptPath": "local/my-game.sh"`    |

Files in `server/static` are public to anyone who can reach the server.
