# Weekly Meter for macOS

Keep your weekly allowance in sight while playing chess or working in another app. This small floating panel shows the percentage remaining, the next reset in local time and when the reading was checked.

![Example panel showing 64% remaining, a reset date and a check time](docs/example.png)

*Example only. The app rendered this panel offscreen with fictional values and dates.*

## Try it

Use a Mac with a graphical login, Node.js 18 or newer and a Codex CLI already signed in through ChatGPT. The launcher checks the ChatGPT app's bundled executables first and falls back to `node` and `codex` on PATH. Bundled paths can change. No npm packages are required.

From the project folder in Terminal, run

```sh
/bin/zsh Meter.command
```

Keep Terminal open for this mode. Choose a folder your terminal can already read. If macOS requests access to a protected folder, cancel and move the project to a folder you control outside Documents, Desktop and Downloads.

| Action | Control |
| --- | --- |
| Move the panel | Drag the percentage |
| Bring the panel forward without toggling | **Week → Show meter** |
| Hide or restore | Control + Option + Command + M, or **Week → Show / Hide meter** |
| Hide | × |
| Check now | ↻ or **Week → Refresh now** |
| Stop | **Week → Quit meter** |

The meter starts visible and requests all macOS Spaces. It brings an unexpectedly hidden panel back, retries when fully covered and moves an unreachable panel onto the main display. An explicit hide lasts until you show the meter or restart it. Exclusive full-screen apps and higher-level windows can still cover the panel.

To change the shortcut, replace the letter in `shortcut.txt` with one uppercase A–Z and restart. The modifiers are fixed and key positions follow a US keyboard. The helper registers one Carbon shortcut. If registration fails, check the Week menu and choose another letter. A shortcut may overlap an app-specific command.

## How readings work

Every two minutes, including while hidden, the app starts the [Codex app server](https://learn.chatgpt.com/docs/app-server) over standard input and output. It checks the existing sign-in with `account/read` and requests `account/rateLimits/read`. The CLI labels the server experimental. A future schema change may interrupt readings.

The meter accepts one seven-day window (10,080 minutes) in the codex bucket. It subtracts the reported percentage used from 100. API spending, credits and token counts do not enter the calculation. The [shared usage guide](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits) describes Pro's shared weekly allowance. The panel uses the shared label only when the CLI reports ChatGPT Pro. Other ChatGPT plans display Codex.

**STALE** means a check failed or the last reading is at least three minutes old. A passed reset hides the old value until a new reading arrives. An error without a reading shows a dash. Check the connection and CLI sign-in, then retry.

The CLI handles authentication and contacts the service. The meter does not read credential files, save reading history or capture your screen. The normal display is visible to anyone viewing your screen.

## Optional login startup and Dock launcher

Quit any standalone copy first. This setup expects the bundled executables in /Applications/ChatGPT.app or executables accessible on the login agent's limited PATH. Run once from the project folder

```sh
/bin/zsh deploy.zsh
```

This copies the runtime into `~/Library/Application Support/WeeklyMeter`, compiles **Weekly Meter.app** there and loads `~/Library/LaunchAgents/local.weeklymeter.plist` for your account. Setup stops if either destination already exists. No administrator access is required. Use the runtime copy of `shortcut.txt` after setup.

Drag **Weekly Meter.app** from that folder to the Dock. Each click toggles the panel or starts it if stopped. A normal quit lasts until the next login or launcher click. The agent retries abnormal exits.

To disable startup and stop the service, run the following. The Dock launcher depends on the loaded agent and will also stop working.

```sh
plist="$HOME/Library/LaunchAgents/local.weeklymeter.plist"
launchctl bootout "gui/$(id -u)" "$plist" && mv "$plist" "$HOME/Library/Application Support/WeeklyMeter/local.weeklymeter.plist"
```

To re-enable, move the plist back to LaunchAgents and log in again. To uninstall after disabling, remove the Dock shortcut and move the WeeklyMeter runtime folder to Trash after reviewing its contents.

## Tests and screenshot

- `node test.cjs` checks validation, freshness, errors and resets offline. Simulated displays exercise visibility recovery, manual hiding and display removal.
- `/bin/zsh Meter.command --example` regenerates the example PNG on a Mac with a display. It renders the panel's own view without starting the account reader or registering a shortcut.
- Optional integration test with the meter closed — `/bin/zsh Meter.command --test` performs two real account reads, tests the helper's internal event queue and prints display values. Keep that output private. Test the actual shortcut separately with another app focused.

## Project status

An independent utility. No OpenAI software, account credentials or compiled applications are included. No license has been selected.
